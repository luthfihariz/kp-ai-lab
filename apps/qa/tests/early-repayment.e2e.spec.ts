import { expect, test } from "@playwright/test";
import { LoginPage } from "../pages/LoginPage";
import { EarlyRepaymentPage } from "../pages/EarlyRepaymentPage";
import { budi } from "../fixtures/users";

const rupiah = {
  principal: "Rp\u00a02.000.000",
  accrued: "Rp\u00a04.000",
  fee: "Rp\u00a020.000",
  total: "Rp\u00a02.024.000",
};

const confirmBody = {
  quoteId: "Q-LN-1001-20261116",
  loanId: "LN-1001",
  virtualAccountNumber: "8808001001116",
  amount: 2024000,
  expiresAt: "2026-11-16T23:59:59+07:00",
};

async function openPayoff(page: import("@playwright/test").Page, loanId: string) {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(budi.email, budi.password);
  await expect(page.getByRole("heading", { name: "Pinjaman Saya" })).toBeVisible();
  const payoff = new EarlyRepaymentPage(page);
  await payoff.goto(loanId);
  return payoff;
}

test.describe("Early repayment", () => {
  test("shows today's payoff for an active loan", async ({ page }) => {
    const payoff = await openPayoff(page, "LN-1001");

    await expect(payoff.heading()).toBeVisible();
    await expect(payoff.row("Sisa pokok")).toContainText(rupiah.principal);
    await expect(payoff.row("Bunga berjalan (2 hari)")).toContainText(rupiah.accrued);
    await expect(payoff.row("Biaya pelunasan")).toContainText(rupiah.fee);
    await expect(payoff.row("Total pelunasan")).toContainText(rupiah.total);
    await expect(payoff.validity()).toBeVisible();
    await expect(payoff.account()).toBeVisible();
    await expect(page.getByText("Bunga terlambat")).toHaveCount(0);
    await expect(page.getByText("Denda", { exact: true })).toHaveCount(0);
    await expect(page.getByText("3275011207900001")).toHaveCount(0);
    await expect(page.getByText("+6281234500001")).toHaveCount(0);
    await expect(page.getByText("8801234501")).toHaveCount(0);
  });

  test("shows an inactive message for a paid-off loan", async ({ page }) => {
    const payoff = await openPayoff(page, "LN-1003");

    await expect(payoff.alert()).toHaveText("Pinjaman ini sudah tidak aktif.");
    await expect(payoff.backLink()).toBeVisible();
    await expect(payoff.confirmButton()).toHaveCount(0);
  });

  test("shows skeleton rows and no amounts while the quote is loading", async ({ page }) => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/loans/LN-1001/early-repayment/quote", async (route) => {
      await gate;
      await route.continue();
    });

    const payoff = await openPayoff(page, "LN-1001");

    await expect(payoff.loading()).toBeVisible();
    await expect(page.getByText(/Rp/)).toHaveCount(0);
    release();
    await expect(payoff.row("Total pelunasan")).toBeVisible();
  });

  test("shows the virtual account after confirm", async ({ page }) => {
    await page.route(/\/early-repayment\/confirm$/, (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(confirmBody) }),
    );
    const payoff = await openPayoff(page, "LN-1001");

    await payoff.confirmButton().click();

    await expect(payoff.virtualAccount()).toBeVisible();
    await expect(payoff.row("Total pelunasan")).toContainText(rupiah.total);
    await expect(page.getByText(rupiah.total)).toHaveCount(2);
    await expect(payoff.confirmButton()).toHaveCount(0);
  });

  test("does not send a second confirm while the first is in flight", async ({ page }) => {
    let calls = 0;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(/\/early-repayment\/confirm$/, async (route) => {
      calls += 1;
      await gate;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(confirmBody) });
    });
    const payoff = await openPayoff(page, "LN-1001");

    await payoff.confirmButton().click();
    await expect(payoff.confirmButton()).toBeDisabled();
    await payoff.confirmButton().click({ force: true });
    expect(calls).toBe(1);
    release();
    await expect(payoff.virtualAccount()).toBeVisible();
  });

  test("lets the borrower recalculate an expired quote", async ({ page }) => {
    let quotes = 0;
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().includes("/early-repayment/quote")) quotes += 1;
    });
    await page.route(/\/early-repayment\/confirm$/, (route) =>
      route.fulfill({
        status: 410,
        contentType: "application/json",
        body: JSON.stringify({ code: "QUOTE_EXPIRED", message: "quote has expired, request a new quote" }),
      }),
    );
    const payoff = await openPayoff(page, "LN-1001");
    await expect(payoff.confirmButton()).toBeVisible();
    const quotesBefore = quotes;

    await payoff.confirmButton().click();
    await expect(payoff.alert()).toHaveText("Penawaran sudah kedaluwarsa.");
    await payoff.recalculateButton().click();

    await expect.poll(() => quotes).toBe(quotesBefore + 1);
    await expect(payoff.confirmButton()).toBeVisible();
  });

  test("shows a retry when confirm fails", async ({ page }) => {
    await page.route(/\/early-repayment\/confirm$/, (route) => route.abort());
    const payoff = await openPayoff(page, "LN-1001");

    await payoff.confirmButton().click();

    await expect(payoff.alert()).toHaveText("Gagal memuat. Coba lagi.");
    await expect(payoff.retryButton()).toBeVisible();
  });
});
