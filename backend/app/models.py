"""
Pydantic models for the Genome Liftover API.
"""
from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class CoordinateInput(BaseModel):
    """A single genomic coordinate (0-based, half-open)."""
    chrom: str = Field(..., description="Chromosome name, e.g. 'chr3' or '3B'")
    start: int = Field(..., ge=0, description="Start position (0-based)")
    end: int = Field(..., ge=0, description="End position (0-based)")


class LiftoverRequest(BaseModel):
    """Request body for the liftover endpoint."""
    species: str = Field(..., description="Species name matching a subdirectory in chains/, e.g. 'maize'")
    source: str = Field(..., description="Source assembly name, e.g. 'B73_RefGen_v4'")
    target: str = Field(..., description="Target assembly name, e.g. 'AGPv3'")
    coordinates: List[CoordinateInput] = Field(
        ...,
        min_length=1,
        max_length=1000,
        description="List of coordinates to convert (max 1000 per request)",
    )


class CoordinateOutput(BaseModel):
    """A successfully converted coordinate."""
    chrom: str
    start: int
    end: int


class LiftoverResultItem(BaseModel):
    """One result entry corresponding to one input coordinate."""
    input: CoordinateInput
    output: Optional[CoordinateOutput] = None
    success: bool
    error: Optional[str] = None


class LiftoverResponse(BaseModel):
    """Response body for the liftover endpoint."""
    status: str = "success"
    results: List[LiftoverResultItem]
    path: Optional[List[str]] = None


class AssemblyPair(BaseModel):
    """An available liftover conversion (includes species for UI filtering)."""
    species: str
    source: str
    target: str
    direct: bool = True


class SpeciesDisplayConfig(BaseModel):
    """Frontend display rule for a species."""
    display_style: Literal["bare", "chr"]


class AssembliesResponse(BaseModel):
    """Response body listing all available assemblies."""
    assemblies: List[AssemblyPair]
    species_config: Dict[str, SpeciesDisplayConfig] = Field(default_factory=dict)
