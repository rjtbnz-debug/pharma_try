from __future__ import annotations

from typing import Callable

from fastapi import Depends, Header, HTTPException


def _enforce_role(expected: str) -> Callable[[str], str]:
    async def dependency(x_role: str = Header(..., alias="X-Role")) -> str:
        if x_role.lower() != expected.lower():
            raise HTTPException(status_code=403, detail="Forbidden: insufficient role")
        return expected.lower()

    return dependency


require_admin = _enforce_role("admin")
require_pharmacy_role = _enforce_role("pharmacy")


async def get_pharmacy_identity(
    _: str = Depends(require_pharmacy_role),
    pharmacy_id: str = Header(..., alias="X-Pharmacy-ID"),
) -> str:
    return pharmacy_id
