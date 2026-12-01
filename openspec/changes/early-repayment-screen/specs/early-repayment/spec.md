# Spec Delta

## ADDED Requirements

### Requirement: Payoff screen shows today's quote
The payoff screen SHALL show the title "Pelunasan Dipercepat", a back link "← Kembali ke pinjaman", and the subtitle "Pinjaman {loanId} · Rekening tujuan dana: {bankName} ****{last 4}". It SHALL list Sisa pokok, Bunga berjalan with the accrued day count, Biaya pelunasan, and Total pelunasan using the quote amounts in the same whole-rupiah format as the loan pages.

#### Scenario: Active loan quote
- **WHEN** the owner opens the payoff screen for an active loan and the quote succeeds
- **THEN** the screen shows the loan id, the masked destination account, each listed component, and a total equal to the quote total

#### Scenario: Worked example amounts
- **WHEN** the quote is the 16 November 2026 example for `LN-1001`
- **THEN** the screen shows sisa pokok Rp 2.000.000, bunga berjalan for 2 hari, biaya pelunasan Rp 20.000, and total pelunasan Rp 2.024.000

### Requirement: Zero components stay off the breakdown
The screen SHALL omit Bunga terlambat when `overdueInterest` is 0 and SHALL omit Denda when `lateFees` is 0. When `earlyRepaymentFee` is 0 the Biaya pelunasan row SHALL show "Gratis".

#### Scenario: Nothing overdue
- **WHEN** `overdueInterest` and `lateFees` are 0
- **THEN** the breakdown has no Bunga terlambat row and no Denda row

#### Scenario: Overdue loan
- **WHEN** `overdueInterest` and `lateFees` are greater than 0
- **THEN** both rows are visible with those amounts

#### Scenario: Last installment
- **WHEN** `earlyRepaymentFee` is 0
- **THEN** Biaya pelunasan shows "Gratis"

### Requirement: Quote validity is shown in Jakarta time
The screen SHALL show "Berlaku sampai {HH:mm} WIB hari ini", with the time taken from `validUntil` in Asia/Jakarta.

#### Scenario: Lab-date quote
- **WHEN** `validUntil` is `2026-11-16T23:59:59+07:00`
- **THEN** the note reads "Berlaku sampai 23:59 WIB hari ini"

### Requirement: Confirm replaces the button with a virtual account
The screen SHALL offer "Konfirmasi pelunasan". While that request is in flight the control SHALL be disabled and a second activation SHALL NOT send another request. On success the screen SHALL replace the button with the virtual account number, a copy control, and the confirmed amount.

#### Scenario: Confirm succeeds
- **WHEN** the borrower confirms a valid quote
- **THEN** the screen shows the returned virtual account number and amount and no longer shows the confirm button

#### Scenario: Confirm is repeated by the server
- **WHEN** confirm returns the same virtual account as a previous confirm of that quote
- **THEN** the screen shows that same number

### Requirement: Inactive loan message
When quote or confirm responds 409 `LOAN_NOT_ACTIVE`, the screen SHALL show "Pinjaman ini sudah tidak aktif." and the back link, and SHALL NOT show a breakdown or a confirm button.

#### Scenario: Paid-off loan
- **WHEN** the owner opens the payoff screen and the quote responds 409 `LOAN_NOT_ACTIVE`
- **THEN** the screen shows "Pinjaman ini sudah tidak aktif." and the back link

### Requirement: Unknown loan message
When the loan request or the quote responds 404 `LOAN_NOT_FOUND`, the screen SHALL show "Pinjaman tidak ditemukan." and SHALL NOT show a breakdown.

#### Scenario: Missing loan
- **WHEN** the owner opens the payoff screen for a loan id that returns 404
- **THEN** the screen shows "Pinjaman tidak ditemukan."

### Requirement: Expired quote can be recalculated
When confirm responds 410 `QUOTE_EXPIRED`, the screen SHALL show "Penawaran sudah kedaluwarsa." and a "Hitung ulang" control that requests a new quote and shows that quote.

#### Scenario: Confirm after expiry
- **WHEN** confirm responds 410 `QUOTE_EXPIRED`
- **THEN** the screen shows "Penawaran sudah kedaluwarsa." and "Hitung ulang"

#### Scenario: Recalculate
- **WHEN** the borrower chooses "Hitung ulang" and the new quote succeeds
- **THEN** the screen shows the new breakdown and the confirm button

### Requirement: Failed load can be retried
When the quote or confirm request fails without a 404, 409, or 410 body, the screen SHALL show "Gagal memuat. Coba lagi." and a retry control that repeats that request.

#### Scenario: Quote request fails
- **WHEN** the quote request fails because the network is unavailable
- **THEN** the screen shows "Gagal memuat. Coba lagi." and a retry control

### Requirement: Loading shows a breakdown skeleton
While the first quote request is in flight, the screen SHALL show skeleton rows in the breakdown card and SHALL NOT show amounts or the confirm button.

#### Scenario: Quote is loading
- **WHEN** the owner opens the payoff screen and the quote has not returned
- **THEN** the breakdown shows skeleton rows and no amounts

### Requirement: Payoff screen hides sensitive identifiers
The payoff screen MUST NOT show a NIK, a phone number, or a full bank account number. The account SHALL appear only as the bank name and the last four digits prefixed with `****`.

#### Scenario: Account is masked
- **WHEN** the loan's bank account ends in 4501 and the bank name is BCA
- **THEN** the subtitle shows "BCA ****4501" and the screen contains neither the full account number, the NIK, nor the phone number
