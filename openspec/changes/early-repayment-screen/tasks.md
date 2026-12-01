# Tasks

## 1. apps/web/src/format.ts

Depends on: none

- [x] 1.1 Add `maskAccount(bankAccountNumber)` that returns `****` plus the last four characters, and `formatTimeWib(validUntil)` that formats the hour and minute in `Asia/Jakarta` joined with `:`. Leave `formatRupiah` and `formatDate` unchanged. Verify `maskAccount("8801234501")` is `****4501` and `formatTimeWib("2026-11-16T23:59:59+07:00")` is `23:59`, and `pnpm --filter @kp/web typecheck` passes.

## 2. apps/web/src/api/client.ts

Depends on: none

- [x] 2.1 Export `ConfirmResponse` as `components["schemas"]["ConfirmResponse"]` beside `EarlyRepaymentQuote`. Do not add a hand-written confirm type. Verify `pnpm --filter @kp/web typecheck` passes.

## 3. apps/web/src/styles.css

Depends on: none

- [x] 3.1 Add a breakdown card and skeleton rows that fit the existing `.page` and `.button` styles. Verify the loading state in 5.1 shows skeleton rows and no rupiah amounts.

## 4. apps/web/src/pages/EarlyRepaymentPage.tsx

Depends on: 1, 2, 3

- [x] 4.1 Replace the placeholder. On open, `GET /api/loans/{id}` and `POST /api/loans/{id}/early-repayment/quote` through `api`. Render the title, "← Kembali ke pinjaman", the subtitle with `maskAccount`, the breakdown rows from the design (hide Bunga terlambat and Denda at 0, "Gratis" when the fee is 0), `formatRupiah` amounts, and "Berlaku sampai {formatTimeWib} WIB hari ini". Map 404 to "Pinjaman tidak ditemukan.", 409 `LOAN_NOT_ACTIVE` to "Pinjaman ini sudah tidak aktif." plus the back link, and any other quote failure to "Gagal memuat. Coba lagi." with retry. Do not render `nik`, `phone`, or `bankAccountNumber`. Verify `pnpm --filter @kp/web typecheck` passes and the screen states in 5.1 match.

- [x] 4.2 Add "Konfirmasi pelunasan". While `confirming`, the button is disabled. `POST /api/loans/{id}/early-repayment/confirm` with `{ quoteId }` and store `ConfirmResponse`. Success replaces the button with the virtual account number, **Salin** (`navigator.clipboard.writeText`), and the amount. 410 `QUOTE_EXPIRED` shows "Penawaran sudah kedaluwarsa." and **Hitung ulang**, which posts the quote again. 409 uses the inactive message. Any other confirm failure uses the retry message and repeats confirm. Verify the confirm states in 5.2 and `pnpm --filter @kp/web typecheck` passes.

## 5. apps/qa

Depends on: 4

- [x] 5.1 Add `apps/qa/pages/EarlyRepaymentPage.ts` and `apps/qa/tests/early-repayment.e2e.spec.ts`. Log in as `budi`. For `LN-1001`, assert sisa pokok `Rp 2.000.000` (the `formatRupiah` string), bunga berjalan for 2 hari, biaya pelunasan `Rp 20.000`, total `Rp 2.024.000`, "Berlaku sampai 23:59 WIB hari ini", "BCA ****4501", and that Bunga terlambat, Denda, the NIK, the phone, and `8801234501` are absent. For `LN-1003`, assert "Pinjaman ini sudah tidak aktif." One behaviour per test. No `waitForTimeout`. Verify `scripts/check.sh apps/qa/tests/early-repayment.e2e.spec.ts` exits 0.

- [x] 5.2 In that same spec, fulfill `POST /api/loans/LN-1001/early-repayment/confirm` with Playwright. A 200 shows virtual account `8808001001116` and amount `Rp 2.024.000` and hides the confirm button. A second click is not sent while the first request is in flight. A 410 shows "Penawaran sudah kedaluwarsa." and **Hitung ulang** requests the quote again. An aborted confirm shows "Gagal memuat. Coba lagi." Verify `scripts/check.sh apps/qa/tests/early-repayment.e2e.spec.ts` exits 0.
