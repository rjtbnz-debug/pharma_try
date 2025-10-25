"""API routers for the medicine catalog."""

from fastapi import APIRouter

from . import batches, medicines


api_router = APIRouter()
api_router.include_router(medicines.router, prefix="/medicines", tags=["medicines"])
api_router.include_router(batches.medicine_batches_router)
api_router.include_router(batches.batch_router)
