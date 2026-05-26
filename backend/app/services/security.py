from __future__ import annotations

import base64
import hashlib
import os

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from backend.app.core.config import get_settings


settings = get_settings()


def _get_key() -> bytes:
    return hashlib.sha256(settings.voucher_secret.encode("utf-8")).digest()


def mask_voucher_code(code: str) -> str:
    return f"MAV-XXXX-XXXX-{code[-4:]}"


def seal_voucher_code(code: str) -> str:
    nonce = os.urandom(12)
    aesgcm = AESGCM(_get_key())
    encrypted = aesgcm.encrypt(nonce, code.encode("utf-8"), None)
    return ".".join(
        [
            base64.urlsafe_b64encode(nonce).decode("utf-8"),
            base64.urlsafe_b64encode(encrypted).decode("utf-8"),
        ]
    )


def unseal_voucher_code(payload: str) -> str:
    try:
        nonce_b64, encrypted_b64 = payload.split(".", maxsplit=1)
        nonce = base64.urlsafe_b64decode(nonce_b64.encode("utf-8"))
        encrypted = base64.urlsafe_b64decode(encrypted_b64.encode("utf-8"))
    except Exception as exc:  # pragma: no cover - defensive parsing
        raise ValueError("Voucher payload is invalid.") from exc

    aesgcm = AESGCM(_get_key())
    return aesgcm.decrypt(nonce, encrypted, None).decode("utf-8")
