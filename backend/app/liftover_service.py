"""
Core liftover service: converts genomic coordinates using cached chain files.
"""
from __future__ import annotations

import logging
from typing import List, Optional, Sequence, Tuple

from .chain_manager import ChainManager
from .models import (
    CoordinateInput,
    CoordinateOutput,
    LiftoverResultItem,
)

logger = logging.getLogger(__name__)


def _chrom_aliases(chrom: str) -> List[str]:
    aliases = [chrom]
    if chrom.lower().startswith("chr"):
        aliases.append(chrom[3:])
    else:
        aliases.append(f"chr{chrom}")
    return list(dict.fromkeys(alias for alias in aliases if alias))


def _try_convert_coordinate(
    lo,
    chrom_candidates: Sequence[str],
    position: int,
) -> Tuple[Optional[str], Optional[list]]:
    for chrom in chrom_candidates:
        result = lo.convert_coordinate(chrom, position)
        if result:
            return chrom, result
    return None, None


def convert_coordinate(
    chain_manager: ChainManager,
    species: str,
    source: str,
    target: str,
    coord: CoordinateInput,
) -> LiftoverResultItem:
    """
    Convert a single coordinate from source to target assembly.

    pyliftover/liftover uses 0-based single-point coordinates.
    For ranges (start != end), both endpoints are converted independently
    and must land on the same chromosome.
    """
    lo = chain_manager.get_liftover(species, source, target)
    if lo is None:
        return LiftoverResultItem(
            input=coord,
            success=False,
            error=f"No chain available for [{species}] {source} → {target}",
        )

    try:
        chrom_candidates = _chrom_aliases(coord.chrom)
        resolved_chrom, result_start = _try_convert_coordinate(lo, chrom_candidates, coord.start)
        if not result_start:
            return LiftoverResultItem(
                input=coord,
                success=False,
                error="Unmapped: start position has no match in target assembly",
            )

        new_chrom, new_start, new_strand = result_start[0]

        # Single-point coordinate
        if coord.start == coord.end:
            return LiftoverResultItem(
                input=coord,
                output=CoordinateOutput(chrom=new_chrom, start=new_start, end=new_start),
                success=True,
            )

        # Range: also convert the end position
        result_end = lo.convert_coordinate(resolved_chrom, coord.end)
        if not result_end:
            return LiftoverResultItem(
                input=coord,
                success=False,
                error="Unmapped: end position has no match in target assembly",
            )

        new_chrom_end, new_end, _ = result_end[0]

        if new_chrom != new_chrom_end:
            return LiftoverResultItem(
                input=coord,
                success=False,
                error=f"Split mapping: start → {new_chrom}, end → {new_chrom_end}",
            )

        # Ensure correct ordering (strand inversion is expected)
        final_start = min(new_start, new_end)
        final_end = max(new_start, new_end)

        return LiftoverResultItem(
            input=coord,
            output=CoordinateOutput(chrom=new_chrom, start=final_start, end=final_end),
            success=True,
        )

    except Exception as e:
        logger.error(f"Liftover error for {coord}: {e}")
        return LiftoverResultItem(
            input=coord,
            success=False,
            error=f"Conversion error: {e}",
        )


def batch_convert(
    chain_manager: ChainManager,
    species: str,
    source: str,
    target: str,
    coordinates: List[CoordinateInput],
) -> List[LiftoverResultItem]:
    """Convert a list of coordinates, returning one result per input."""
    return [
        convert_coordinate(chain_manager, species, source, target, coord)
        for coord in coordinates
    ]


def batch_convert_multihop(
    chain_manager: ChainManager,
    species: str,
    path: List[str],
    coordinates: List[CoordinateInput],
) -> List[LiftoverResultItem]:
    """Convert coordinates through a multi-hop path (e.g., v3 → v4 → v5)."""
    results: List[LiftoverResultItem] = []

    for original_coord in coordinates:
        current_coord = original_coord
        success = True
        error_msg = None
        final_output = None

        for i in range(len(path) - 1):
            hop_source = path[i]
            hop_target = path[i + 1]
            hop_result = convert_coordinate(chain_manager, species, hop_source, hop_target, current_coord)

            if not hop_result.success:
                success = False
                error_msg = f"Failed at {hop_source} → {hop_target}: {hop_result.error}"
                break

            final_output = hop_result.output
            # Use output as input for next hop
            current_coord = CoordinateInput(
                chrom=final_output.chrom,
                start=final_output.start,
                end=final_output.end,
            )

        if success and final_output:
            results.append(LiftoverResultItem(
                input=original_coord,
                output=final_output,
                success=True,
            ))
        else:
            results.append(LiftoverResultItem(
                input=original_coord,
                success=False,
                error=error_msg or "Unknown error",
            ))

    return results
