"""Caching utilities for the medicine catalog, backed by Redis or a compatible fallback."""

from __future__ import annotations

import json
import logging
import os
from typing import Any, Dict, Optional

from redis import Redis
from redis.exceptions import RedisError

try:  # pragma: no cover - optional dependency for local development
    import fakeredis
except ModuleNotFoundError:  # pragma: no cover
    fakeredis = None  # type: ignore


logger = logging.getLogger(__name__)


class CatalogCache:
    """Simple wrapper that provides caching helpers for catalog payloads."""

    PREFIX = "medicine_catalog:"
    TTL_SECONDS = int(os.getenv("CATALOG_CACHE_TTL", "300"))

    def __init__(self) -> None:
        self.client = self._init_client()

    def _init_client(self) -> Redis:
        redis_url = os.getenv("REDIS_URL")
        if redis_url:
            logger.info("Connecting to Redis at %s", redis_url)
            return Redis.from_url(redis_url, decode_responses=True)

        if fakeredis is None:
            raise RuntimeError(
                "fakeredis is required when no REDIS_URL is configured. Install fakeredis or set up Redis."
            )

        logger.info("Using in-memory fakeredis instance for caching")
        return fakeredis.FakeStrictRedis(decode_responses=True)

    def build_key(self, *, search: Optional[str], category: Optional[str], availability: Optional[str]) -> str:
        parts = [part or "*" for part in (search, category, availability)]
        joined = "|".join(parts)
        return f"{self.PREFIX}{joined}"

    def get_catalog(self, key: str) -> Optional[Any]:
        try:
            payload = self.client.get(key)
        except RedisError as exc:  # pragma: no cover - defensive logging
            logger.warning("Failed to read from cache: %s", exc)
            return None
        if not payload:
            return None
        return json.loads(payload)

    def set_catalog(self, key: str, data: Any) -> None:
        try:
            self.client.set(key, json.dumps(data), ex=self.TTL_SECONDS)
        except RedisError as exc:  # pragma: no cover
            logger.warning("Failed to write to cache: %s", exc)

    def invalidate_all(self) -> None:
        try:
            keys = self.client.keys(f"{self.PREFIX}*")
            if keys:
                self.client.delete(*keys)
        except RedisError as exc:  # pragma: no cover
            logger.warning("Failed to invalidate cache: %s", exc)


_catalog_cache: Optional[CatalogCache] = None


def get_catalog_cache() -> CatalogCache:
    global _catalog_cache
    if _catalog_cache is None:
        _catalog_cache = CatalogCache()
    return _catalog_cache
