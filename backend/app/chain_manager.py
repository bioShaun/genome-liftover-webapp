"""
Chain file manager: auto-discovers chain files from species subdirectories,
and lazily loads them on first use.

Directory convention: chains/<species>/{source}_to_{target}.chain[.gz]
Example: chains/maize/B73_RefGen_v4_to_AGPv3.chain.gz
"""
from __future__ import annotations

import re
import logging
import threading
from collections import deque
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Union

from liftover import ChainFile

logger = logging.getLogger(__name__)

# Pattern: {source}_to_{target}.chain[.gz]
CHAIN_FILENAME_PATTERN = re.compile(
    r"^(.+?)_to_(.+?)\.chain(?:\.gz)?$"
)


@dataclass(frozen=True)
class AssemblyKey:
    """Unique identifier for a liftover pair."""
    species: str
    source: str
    target: str


class ChainManager:
    """
    Manages chain file discovery and lazy-loading with caching.

    Directory layout:
        chains/
          <species>/
            {source}_to_{target}.chain.gz

    - discover(): scans filenames only (instant, no I/O on chain content)
    - get_liftover(): loads chain on first access, caches for subsequent calls
    """

    def __init__(self, chains_dir: Union[str, Path]):
        self.chains_dir = Path(chains_dir)
        # key -> path to chain file (registered but not yet loaded)
        self._paths: Dict[AssemblyKey, Path] = {}
        # key -> loaded ChainFile instance (lazy)
        self._cache: Dict[AssemblyKey, ChainFile] = {}
        # thread lock for safe lazy loading
        self._lock = threading.Lock()

    def discover(self) -> None:
        """
        Scan species subdirectories and register available pairs.
        Only reads directory + file names — no chain content is loaded.
        Completes in milliseconds regardless of chain file count/size.
        """
        if not self.chains_dir.exists():
            logger.warning(f"Chains directory not found: {self.chains_dir}")
            return

        count = 0
        for species_dir in sorted(self.chains_dir.iterdir()):
            if not species_dir.is_dir():
                continue
            species = species_dir.name

            for f in sorted(species_dir.iterdir()):
                if not f.is_file():
                    continue
                match = CHAIN_FILENAME_PATTERN.match(f.name)
                if not match:
                    continue

                source = match.group(1)
                target = match.group(2)
                key = AssemblyKey(species=species, source=source, target=target)
                self._paths[key] = f
                count += 1
                logger.info(f"  Registered: [{species}] {source} → {target}")

        logger.info(f"Chain discovery complete. {count} pair(s) registered.")

    def get_all_keys(self) -> List[AssemblyKey]:
        """Return all available assembly keys."""
        return list(self._paths.keys())

    def get_species_list(self) -> List[str]:
        """Return sorted unique species names."""
        return sorted({k.species for k in self._paths})

    def has_pair(self, species: str, source: str, target: str) -> bool:
        """Check if a (species, source, target) triple is available."""
        return AssemblyKey(species=species, source=source, target=target) in self._paths

    def get_liftover(self, species: str, source: str, target: str) -> Optional[ChainFile]:
        """
        Get a ChainFile instance, lazily loading the chain on first access.
        Thread-safe via double-check locking.
        """
        key = AssemblyKey(species=species, source=source, target=target)

        # Fast path: already cached
        if key in self._cache:
            return self._cache[key]

        # Not registered at all
        if key not in self._paths:
            return None

        # Slow path: load chain file with lock
        with self._lock:
            if key in self._cache:  # double-check
                return self._cache[key]

            chain_path = self._paths[key]
            logger.info(
                f"Loading chain (first access): [{species}] {source} → {target} ..."
            )
            try:
                lo = ChainFile(str(chain_path), one_based=False)
                self._cache[key] = lo
                logger.info(f"  ✓ Loaded and cached: [{species}] {source} → {target}")
                return lo
            except Exception as e:
                logger.error(f"  ✗ Failed to load {chain_path.name}: {e}")
                return None

    def find_path(self, species: str, source: str, target: str) -> Optional[List[str]]:
        """
        BFS to find shortest conversion path within a species.
        Returns list of assembly names forming the path, e.g. ["v3", "v4", "v5"].
        Returns None if no path exists. Max 3 hops.
        """
        if source == target:
            return [source]

        # Build adjacency list for this species
        adj: Dict[str, List[str]] = {}
        for key in self._paths:
            if key.species != species:
                continue
            adj.setdefault(key.source, []).append(key.target)

        # BFS
        queue = deque([(source, [source])])
        visited = {source}
        max_hops = 3

        while queue:
            current, path = queue.popleft()
            if len(path) > max_hops + 1:
                break
            for neighbor in adj.get(current, []):
                if neighbor == target:
                    return path + [neighbor]
                if neighbor not in visited:
                    visited.add(neighbor)
                    queue.append((neighbor, path + [neighbor]))
        return None

    def get_all_reachable_pairs(self, species: str) -> List[tuple]:
        """
        Return all (source, target, direct) triples for a species.
        Includes indirect pairs found via BFS. direct=True for chains that exist,
        direct=False for transitive paths.
        """
        # Get all assemblies for this species
        assemblies = set()
        for key in self._paths:
            if key.species == species:
                assemblies.add(key.source)
                assemblies.add(key.target)

        result = []
        for src in assemblies:
            for tgt in assemblies:
                if src == tgt:
                    continue
                direct = self.has_pair(species, src, tgt)
                if direct:
                    result.append((src, tgt, True))
                else:
                    path = self.find_path(species, src, tgt)
                    if path:
                        result.append((src, tgt, False))
        return result
