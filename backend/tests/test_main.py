"""Tests for FastAPI routes in app.main."""

import asyncio

from app.chain_manager import AssemblyKey
from app.main import chain_manager, get_assemblies


def test_get_assemblies_returns_species_config(monkeypatch):
    monkeypatch.setattr(chain_manager, "get_species_list", lambda: ["maize", "wheat"])
    monkeypatch.setattr(
        chain_manager,
        "get_all_reachable_pairs",
        lambda species: {
            "maize": [("B73_RefGen_v4", "AGPv3", True)],
            "wheat": [("IWGSC1.1", "IWGSC2.1", True)],
        }.get(species, []),
    )

    response = asyncio.run(get_assemblies(None))

    assert response.model_dump() == {
        "assemblies": [
            {"species": "maize", "source": "B73_RefGen_v4", "target": "AGPv3", "direct": True},
            {"species": "wheat", "source": "IWGSC1.1", "target": "IWGSC2.1", "direct": True},
        ],
        "species_config": {
            "maize": {"display_style": "bare"},
            "wheat": {"display_style": "bare"},
        },
    }
