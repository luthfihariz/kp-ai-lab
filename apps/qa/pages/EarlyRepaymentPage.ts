import type { Page } from "@playwright/test";

export class EarlyRepaymentPage {
  constructor(private readonly page: Page) {}

  async goto(loanId: string) {
    await this.page.goto(`/loans/${loanId}/early-repayment`);
  }

  heading() {
    return this.page.getByRole("heading", { name: "Pelunasan Dipercepat" });
  }

  row(label: string) {
    return this.page.getByRole("listitem").filter({ hasText: label });
  }

  validity() {
    return this.page.getByText("Berlaku sampai 23:59 WIB hari ini");
  }

  account() {
    return this.page.getByText("BCA ****4501");
  }

  loading() {
    return this.page.getByRole("status", { name: "Memuat rincian" });
  }

  alert() {
    return this.page.getByRole("alert");
  }

  confirmButton() {
    return this.page.getByRole("button", { name: "Konfirmasi pelunasan" });
  }

  recalculateButton() {
    return this.page.getByRole("button", { name: "Hitung ulang" });
  }

  retryButton() {
    return this.page.getByRole("button", { name: "Coba lagi" });
  }

  virtualAccount() {
    return this.page.getByText("8808001001116");
  }

  backLink() {
    return this.page.getByRole("link", { name: "← Kembali ke pinjaman" });
  }
}
