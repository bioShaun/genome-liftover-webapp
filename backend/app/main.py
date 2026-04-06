"""
Genome Liftover API — FastAPI Application Entry Point.

Features:
- Auto-discovers chain files at startup (instant, filename-only scan)
- Lazy-loads chain files on first request per pair, then caches in memory
- Species-aware: chains organized in chains/<species>/ subdirectories
- Rate limiting: 60 requests/minute/IP, max 1000 coordinates per request
- CORS enabled for frontend consumption
"""
from __future__ import annotations

import os
import logging
from pathlib import Path
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from .chain_manager import ChainManager
from .liftover_service import batch_convert, batch_convert_multihop
from .models import (
    AssembliesResponse,
    AssemblyPair,
    LiftoverRequest,
    LiftoverResponse,
)
from .species_config import SPECIES_CONFIG

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Chains directory: project_root/chains/  (overridable via env var)
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
CHAINS_DIR = os.environ.get("CHAINS_DIR", str(PROJECT_ROOT / "chains"))

# ---------------------------------------------------------------------------
# Rate limiter (optimization #5)
# ---------------------------------------------------------------------------
limiter = Limiter(key_func=get_remote_address)

# ---------------------------------------------------------------------------
# Chain manager (lazy loading, optimization #4 variant)
# ---------------------------------------------------------------------------
chain_manager = ChainManager(CHAINS_DIR)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Only scans filenames — no chain content loaded, starts instantly
    logger.info(f"Scanning chain files from: {CHAINS_DIR}")
    chain_manager.discover()
    keys = chain_manager.get_all_keys()
    logger.info(f"{len(keys)} pair(s) registered across {len(chain_manager.get_species_list())} species.")
    for k in keys:
        logger.info(f"  • [{k.species}] {k.source} → {k.target}")
    logger.info("Server ready. Chain files load on first request per pair.")
    yield
    logger.info("Shutting down.")


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Genome Liftover API",
    description=(
        "Universal plant genome coordinate conversion service. "
        "Add chain files under chains/<species>/ to extend species support."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/api/v1/assemblies", response_model=AssembliesResponse)
async def get_assemblies(species: Optional[str] = Query(None, description="Filter by species name")):
    """
    Return all available source→target assembly pairs.
    Optionally filter by species: /api/v1/assemblies?species=maize
    Includes indirect (transitive) pairs discovered via BFS.
    """
    if species:
        species_list = [species]
    else:
        species_list = chain_manager.get_species_list()

    assemblies = []
    for sp in species_list:
        for src, tgt, direct in chain_manager.get_all_reachable_pairs(sp):
            assemblies.append(AssemblyPair(species=sp, source=src, target=tgt, direct=direct))

    available_species = {a.species for a in assemblies}
    return AssembliesResponse(
        assemblies=assemblies,
        species_config={
            species_name: config
            for species_name, config in SPECIES_CONFIG.items()
            if species_name in available_species
        },
    )


@app.post("/api/v1/liftover", response_model=LiftoverResponse)
@limiter.limit("60/minute")
async def liftover(request: Request, body: LiftoverRequest):
    """Convert genomic coordinates from source to target assembly."""
    path = chain_manager.find_path(body.species, body.source, body.target)
    if not path:
        raise HTTPException(
            status_code=400,
            detail={
                "error": f"No conversion path for [{body.species}] {body.source!r} → {body.target!r}",
            },
        )

    if len(path) == 2:
        # Direct conversion
        results = batch_convert(chain_manager, body.species, body.source, body.target, body.coordinates)
    else:
        # Multi-hop conversion
        results = batch_convert_multihop(chain_manager, body.species, path, body.coordinates)

    return LiftoverResponse(results=results, path=path)


@app.get("/health")
async def health():
    """Health check: returns loaded species and registered pair count."""
    keys = chain_manager.get_all_keys()
    return {
        "status": "ok",
        "species": chain_manager.get_species_list(),
        "pairs_registered": len(keys),
        "pairs_cached": sum(1 for k in keys if k in chain_manager._cache),
    }
