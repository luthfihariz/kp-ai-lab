# Design

## Context

See proposal.md for why this change exists. Screen behavior is the added requirements in specs/early-repayment/spec.md. Quote calculation requirements are unchanged.

`EarlyRepaymentPage` is a placeholder at `/loans/:id/early-repayment`. `LoanDetailPage` already links **Pelunasan Dipercepat** when `loan.status === "ACTIVE"`. Pages call `api` from `apps/web/src/api/client.ts`. Money and dates go through `formatRupiah` and `formatDate` in `apps/web/src/format.ts`. `formatRupiah(2000000)` is `Rp` plus a narrow no-break space plus `2.000.000`. There is no time formatter. `EarlyRepaymentQuote` is already aliased. `ConfirmResponse` exists on the generated schema and is not aliased.

`POST /api/loans/{id}/early-repayment/quote` is implemented. `POST /api/loans/{id}/early-repayment/confirm` is in `contract/openapi.yaml` and is not mounted in `apps/api`. The quote body has no bank fields. `GET /api/loans/{id}` returns `borrower.bankName` and the full `borrower.bankAccountNumber`.

## Goals / Non-Goals

**Goals:**

- One page that loads the loan and the quote, renders the design states, and confirms through the contract client.
- Masking and the Jakarta clock time live next to the existing formatters so the page does not format money or accounts inline.

**Non-Goals:**

- Implementing confirm or the payment callback.
- Changing `GET /api/loans/{id}` or the loan detail page, which still shows the account the API returns.
- A new HTTP client, hand-written API types, or a state library.

## Decisions

### The page owns a small state union

`apps/web/src/pages/EarlyRepaymentPage.tsx` keeps the route. Local state is one of `loading`, `quote`, `inactive`, `notFound`, `expired`, `failed`, `confirming`, `confirmed`. `failed` remembers whether retry repeats the quote or the confirm. No new module.

On open, the page fires both calls:

- `api.GET("/api/loans/{id}", { params: { path: { id } } })` for `borrower.bankName` and `borrower.bankAccountNumber`
- `api.POST("/api/loans/{id}/early-repayment/quote", { params: { path: { id } } })` for the `EarlyRepaymentQuote`

404 on either call is `notFound`. 409 `LOAN_NOT_ACTIVE` on the quote is `inactive`. Any other quote failure is `failed` with retry on the quote. A quote is shown only when both calls succeed.

Confirm is `api.POST("/api/loans/{id}/early-repayment/confirm", { params: { path: { id } }, body: { quoteId } })`. 410 `QUOTE_EXPIRED` is `expired`. 409 is `inactive`. Other failures are `failed` with retry on confirm. Success stores the `ConfirmResponse` and renders the virtual-account card instead of the button. The button's `disabled` flag is the `confirming` state, so a second click does not send another request.

**Hitung ulang** clears `expired` and posts the quote again. The copy control label is **Salin** and writes `virtualAccountNumber` with `navigator.clipboard.writeText`. The design notes name a copy control and do not name the label.

Status comes from `response.status` and `error.code` on the openapi-fetch result. The page does not branch on `error.message`.

### Formatters and the client alias

Add `maskAccount(bankAccountNumber)` in `format.ts`. It returns `****` plus the last four characters. The subtitle is `Pinjaman {loan.id} · Rekening tujuan dana: {bankName} {maskAccount(...)}`. The page never puts `nik`, `phone`, or `bankAccountNumber` into the rendered tree or into `console`.

Add `formatTimeWib(validUntil)` in `format.ts`. It reads hour and minute in `Asia/Jakarta` and joins them with `:`. The default `id-ID` time format is `23.59`, which would miss the spec text `23:59`.

Add `export type ConfirmResponse = components["schemas"]["ConfirmResponse"]` in `client.ts`. Do not declare the confirm body by hand.

Amounts use `formatRupiah`. Rows:

| Label | Field | When |
|---|---|---|
| Sisa pokok | `outstandingPrincipal` | always |
| Bunga terlambat | `overdueInterest` | only if greater than 0 |
| Bunga berjalan ({accruedInterestDays} hari) | `accruedInterest` | always |
| Denda | `lateFees` | only if greater than 0 |
| Biaya pelunasan | `earlyRepaymentFee`, or the text `Gratis` | always |
| Total pelunasan | `total` | always |

Loading is skeleton rows inside the breakdown card in `apps/web/src/styles.css`, using the existing `.page` and `.button` styles. The inactive, missing, and network messages use `role="alert"`, matching `LoanDetailPage`.

### Confirm stays a contract call

This change does not add `apps/api` routes. The web client already has the confirm path in `schema.ts`. Quote states can run against the lab API. The virtual-account state is checked against `pnpm mock` (Prism on the OpenAPI contract) until confirm exists.

## Risks / Trade-offs

- [Confirm is not implemented, so the real API will not return a virtual account] → The page still calls the contract operation. Do not stub a fake account in the page. Verify that state with the contract mock.
- [Loan detail JSON still contains the full account, NIK, and phone] → The payoff screen renders `maskAccount` only. Changing that GET response is out of scope.
- [`formatRupiah` uses a narrow no-break space] → Keep it. The loan pages already use that string, and the spec asks for the same format.
- [Clipboard write can fail without a secure context] → **Salin** still shows. A failed write leaves the number visible so the borrower can copy it manually.

## Migration Plan

No schema change and no API change. Rollback is restoring the placeholder page. The loan list, loan detail, and quote route stay as they are.
