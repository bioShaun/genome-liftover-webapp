"""
Species-level display configuration shared with the frontend.
"""
from __future__ import annotations

from typing import Dict, Literal, TypedDict


DisplayStyle = Literal["bare", "chr"]


class SpeciesDisplayConfigDict(TypedDict):
    display_style: DisplayStyle


SPECIES_CONFIG: Dict[str, SpeciesDisplayConfigDict] = {
    "maize": {"display_style": "bare"},
    "wheat": {"display_style": "bare"},
}
