# Proposal

## Why

A borrower can already open an active loan and follow **Pelunasan Dipercepat**, but the page only says the screen is built during the lab. They still cannot see today's payoff or get a virtual account without customer service. The quote API exists; this change is the screen in `docs/design/design-early-repayment.md`.

## What Changes

- Replace the placeholder at `/loans/:id/early-repayment` with the payoff screen: breakdown, total, validity, and confirm.
- Load the quote with `POST /api/loans/{id}/early-repayment/quote` and show each component in Bahasa Indonesia, formatted as rupiah. Hide overdue interest and late fees when they are 0. Show the early repayment fee as "Gratis" when it is 0.
- Confirm with `POST /api/loans/{id}/early-repayment/confirm` and replace the button with the virtual account number, a copy control, and the amount. Keep the button disabled while that request is in flight.
- Show the design states: loading skeletons, 409 "Pinjaman ini sudah tidak aktif.", 410 "Penawaran sudah kedaluwarsa." with **Hitung ulang**, and a network error with retry.
- Show the destination account as `{bankName} ****{last 4}` from the loan detail. Do not render a NIK, phone number, or full bank account on this page.
- Leave quote calculation, confirm, and the payment callback unimplemented in `apps/api`. Confirm is in the contract and is not in the API yet; the screen calls it as specified.

## Capabilities

### New Capabilities

### Modified Capabilities

- `early-repayment`: Add the borrower-facing payoff screen: quote breakdown, confirm to a virtual account, loading and error states, and masking. Quote calculation requirements stay as they are.

## Impact

- `apps/web`: `EarlyRepaymentPage`, a Jakarta time formatter next to `formatRupiah` and `formatDate`, a `ConfirmResponse` alias in `client.ts`, and styles for the breakdown and virtual-account card. The active-loan link on `LoanDetailPage` already points here.
- APIs used, not changed: `GET /api/loans/{id}`, `POST .../early-repayment/quote` (implemented), `POST .../early-repayment/confirm` (contract only). No new error codes.
- `apps/qa`: a browser test for the visible quote and the confirm result. Confirm is checked against the contract mock until the API exists.
- Out of scope: partial repayment, refunds, payment-provider signatures, masking on the loan detail page, and marking the loan `PAID_OFF` after the borrower pays.
