"""
backend/services/cache_service.py
Resilient Upstash Redis Caching Service for IP-SAKTI.

Provides dual async/sync caching interfaces for:
- Orchestrator LLM response caching (24h TTL)
- Hybrid RAG retrieved evidence & Cross-Encoder rerank caching (7d TTL)
- BGE-M3 query embedding vector caching (30d TTL)
- Product context caching (1h TTL)

Includes automatic graceful degradation: if Upstash is unconfigured or unreachable,
calls log a warning and return None without raising exceptions or disrupting the user.
"""

import os
import json
import hashlib
from typing import Any, Optional, Dict, List

_cache_service_instance = None


class CacheService:
    def __init__(self):
        self.url = os.getenv("UPSTASH_REDIS_REST_URL")
        self.token = os.getenv("UPSTASH_REDIS_REST_TOKEN")
        self._async_redis = None
        self._sync_redis = None
        self.enabled = bool(self.url and self.token)
        
        if not self.enabled:
            print("[CACHE_SERVICE] Upstash credentials not found in env. Caching disabled.")
        else:
            print("[CACHE_SERVICE] Upstash Redis caching enabled.")

    def _get_async_redis(self):
        if not self.enabled:
            return None
        if self._async_redis is None:
            try:
                from upstash_redis.asyncio import Redis as AsyncRedis
                self._async_redis = AsyncRedis(url=self.url, token=self.token)
            except Exception as e:
                print(f"[CACHE_SERVICE] Failed to initialize AsyncRedis client: {e}")
                self._async_redis = None
        return self._async_redis

    def _get_sync_redis(self):
        if not self.enabled:
            return None
        if self._sync_redis is None:
            try:
                from upstash_redis import Redis as SyncRedis
                self._sync_redis = SyncRedis(url=self.url, token=self.token)
            except Exception as e:
                print(f"[CACHE_SERVICE] Failed to initialize SyncRedis client: {e}")
                self._sync_redis = None
        return self._sync_redis

    @staticmethod
    def hash_key(prefix: str, *parts: str) -> str:
        """
        Build a standardized, sanitized Redis key from arbitrary text parts.
        Format: {prefix}:{sha256(content)}
        """
        combined = ":::".join(str(p).strip().lower() for p in parts if p is not None)
        h = hashlib.sha256(combined.encode("utf-8")).hexdigest()
        return f"{prefix}:{h}"

    # ---------------------------------------------------------
    # Async Methods (used in async routes, RAGAdapter, Orchestrator)
    # ---------------------------------------------------------
    async def get(self, key: str) -> Optional[str]:
        client = self._get_async_redis()
        if not client:
            return None
        try:
            val = await client.get(key)
            return val
        except Exception as e:
            print(f"[CACHE_SERVICE] Async GET failed for key '{key}': {e}")
            return None

    async def set(self, key: str, value: str, ex: Optional[int] = None) -> bool:
        client = self._get_async_redis()
        if not client:
            return False
        try:
            kwargs = {"ex": ex} if ex else {}
            await client.set(key, value, **kwargs)
            return True
        except Exception as e:
            print(f"[CACHE_SERVICE] Async SET failed for key '{key}': {e}")
            return False

    async def get_json(self, key: str) -> Optional[Any]:
        raw = await self.get(key)
        if raw is None:
            return None
        try:
            return json.loads(raw)
        except Exception as e:
            print(f"[CACHE_SERVICE] JSON decode error for key '{key}': {e}")
            return None

    async def set_json(self, key: str, value: Any, ex: Optional[int] = None) -> bool:
        try:
            raw = json.dumps(value, ensure_ascii=False)
            return await self.set(key, raw, ex=ex)
        except Exception as e:
            print(f"[CACHE_SERVICE] JSON encode error for key '{key}': {e}")
            return False

    async def delete(self, key: str) -> bool:
        client = self._get_async_redis()
        if not client:
            return False
        try:
            await client.delete(key)
            return True
        except Exception as e:
            print(f"[CACHE_SERVICE] Async DELETE failed for key '{key}': {e}")
            return False

    # ---------------------------------------------------------
    # Sync Methods (used in sync embedding pipeline)
    # ---------------------------------------------------------
    def get_json_sync(self, key: str) -> Optional[Any]:
        client = self._get_sync_redis()
        if not client:
            return None
        try:
            raw = client.get(key)
            if raw is None:
                return None
            return json.loads(raw)
        except Exception as e:
            print(f"[CACHE_SERVICE] Sync GET JSON failed for key '{key}': {e}")
            return None

    def set_json_sync(self, key: str, value: Any, ex: Optional[int] = None) -> bool:
        client = self._get_sync_redis()
        if not client:
            return False
        try:
            raw = json.dumps(value, ensure_ascii=False)
            kwargs = {"ex": ex} if ex else {}
            client.set(key, raw, **kwargs)
            return True
        except Exception as e:
            print(f"[CACHE_SERVICE] Sync SET JSON failed for key '{key}': {e}")
            return False


def get_cache_service() -> CacheService:
    global _cache_service_instance
    if _cache_service_instance is None:
        _cache_service_instance = CacheService()
    return _cache_service_instance
