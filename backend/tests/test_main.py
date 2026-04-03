"""Tests for FastAPI routes in app.main."""

import asyncio

from app.chain_manager import AssemblyKey
from app.main import chain_manager, get_assemblies


def test_get_assemblies_returns_species_config(monkeypatch):
    monkeypatch.setattr(
        chain_manager,
        "get_all_keys",
        lambda: [
            AssemblyKey(species="maize", source="B73_RefGen_v4", target="AGPv3"),
            AssemblyKey(species="wheat", source="IWGSC1.1", target="IWGSC2.1"),
        ],
    )
    monkeypatch.setattr(chain_manager, "get_species_list", lambda: ["maize", "wheat"])

    response = asyncio.run(get_assemblies(None))

    assert response.model_dump() == {
        "assemblies": [
            {"species": "maize", "source": "B73_RefGen_v4", "target": "AGPv3"},
            {"species": "wheat", "source": "IWGSC1.1", "target": "IWGSC2.1"},
        ],
        "species_config": {
            "maize": {"display_style": "bare"},
            "wheat": {"display_style": "bare"},
        },
    }
