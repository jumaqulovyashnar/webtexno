from django.core.cache import cache
import json
from typing import Any, Optional, Callable


class CacheService:
    DEFAULT_TIMEOUT = 300  # 5 daqiqa

    @staticmethod
    def get_or_set(key: str, callback: Callable[[], Any], timeout: int = DEFAULT_TIMEOUT) -> Any:
        cached_val = cache.get(key)
        if cached_val is not None:
            return cached_val
        val = callback()
        cache.set(key, val, timeout)
        return val

    @staticmethod
    def invalidate(key: str):
        cache.delete(key)

    @staticmethod
    def invalidate_prefix(prefix: str):
        # Locmem yoki redis uchun xavfsiz tozalash
        try:
            cache.delete_pattern(f"{prefix}*")
        except AttributeError:
            cache.clear()
