from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from backend.app.core.database import get_session
from backend.app.schemas.contracts import (
    MutationResponse,
    VoucherClaimResponse,
    VoucherIssueRequest,
    VoucherRedeemRequest,
    VoucherReminderRequest,
    VouchersResponse,
)
from backend.app.services.operations import (
    get_vouchers_data,
    issue_voucher,
    open_voucher_by_token,
    redeem_voucher_by_token,
    send_voucher_reminder,
)


router = APIRouter(prefix="/vouchers", tags=["vouchers"])


@router.get("", response_model=VouchersResponse)
def read_vouchers(session: Session = Depends(get_session)) -> VouchersResponse:
    return get_vouchers_data(session)


@router.post("/issue", response_model=MutationResponse)
def post_issue_voucher(
    payload: VoucherIssueRequest, session: Session = Depends(get_session)
) -> MutationResponse:
    return issue_voucher(session, payload)


@router.post("/remind", response_model=MutationResponse)
def post_remind_voucher(
    payload: VoucherReminderRequest, session: Session = Depends(get_session)
) -> MutationResponse:
    return send_voucher_reminder(session, payload.voucher_id, payload.actor_role)


@router.post("/redeem", response_model=MutationResponse)
def post_redeem_voucher(
    payload: VoucherRedeemRequest, session: Session = Depends(get_session)
) -> MutationResponse:
    return redeem_voucher_by_token(session, payload.token)


@router.get("/claim/{token}", response_model=VoucherClaimResponse)
def read_claim_voucher(token: str, session: Session = Depends(get_session)) -> VoucherClaimResponse:
    payload = open_voucher_by_token(session, token)
    if not payload:
        raise HTTPException(status_code=404, detail="Voucher not found.")
    return payload
