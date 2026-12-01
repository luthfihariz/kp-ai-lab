import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, type ConfirmResponse, type EarlyRepaymentQuote, type LoanDetail } from "../api/client";
import { formatRupiah, formatTimeWib, maskAccount } from "../format";

type QuoteView = { loan: LoanDetail; quote: EarlyRepaymentQuote };

type Screen =
  | { kind: "loading" }
  | ({ kind: "quote" } & QuoteView)
  | { kind: "inactive" }
  | { kind: "notFound" }
  | ({ kind: "expired" } & QuoteView)
  | ({ kind: "failed"; retry: "quote" })
  | ({ kind: "failed"; retry: "confirm" } & QuoteView)
  | ({ kind: "confirming" } & QuoteView)
  | ({ kind: "confirmed"; confirmation: ConfirmResponse } & QuoteView);

function codeOf(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = error.code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

export function EarlyRepaymentPage() {
  const { id = "" } = useParams();
  const [screen, setScreen] = useState<Screen>({ kind: "loading" });
  const [reload, setReload] = useState(0);
  const confirmingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setScreen({ kind: "loading" });

    Promise.all([
      api.GET("/api/loans/{id}", { params: { path: { id } }, signal: controller.signal }),
      api.POST("/api/loans/{id}/early-repayment/quote", { params: { path: { id } }, signal: controller.signal }),
    ])
      .then(([loanResult, quoteResult]) => {
        if (controller.signal.aborted) return;
        const loanStatus = loanResult.response.status;
        const quoteStatus = quoteResult.response.status;
        if (loanStatus === 404 || quoteStatus === 404) {
          setScreen({ kind: "notFound" });
          return;
        }
        if (quoteStatus === 409 && codeOf(quoteResult.error) === "LOAN_NOT_ACTIVE") {
          setScreen({ kind: "inactive" });
          return;
        }
        if (!loanResult.data || !quoteResult.data) {
          setScreen({ kind: "failed", retry: "quote" });
          return;
        }
        setScreen({ kind: "quote", loan: loanResult.data, quote: quoteResult.data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setScreen({ kind: "failed", retry: "quote" });
      });

    return () => controller.abort();
  }, [id, reload]);

  async function confirm(view: QuoteView) {
    if (confirmingRef.current) return;
    confirmingRef.current = true;
    setScreen({ ...view, kind: "confirming" });
    try {
      const result = await api.POST("/api/loans/{id}/early-repayment/confirm", {
        params: { path: { id } },
        body: { quoteId: view.quote.quoteId },
      });
      const status = result.response.status;
      const code = codeOf(result.error);
      if (status === 410 && code === "QUOTE_EXPIRED") {
        setScreen({ ...view, kind: "expired" });
      } else if (status === 409 && code === "LOAN_NOT_ACTIVE") {
        setScreen({ kind: "inactive" });
      } else if (status === 404) {
        setScreen({ kind: "notFound" });
      } else if (result.data) {
        setScreen({ ...view, kind: "confirmed", confirmation: result.data });
      } else {
        setScreen({ ...view, kind: "failed", retry: "confirm" });
      }
    } catch {
      setScreen({ ...view, kind: "failed", retry: "confirm" });
    } finally {
      confirmingRef.current = false;
    }
  }

  const quoteView = screen.kind === "quote" || screen.kind === "confirming" || screen.kind === "confirmed" || screen.kind === "expired"
    ? screen
    : null;

  return (
    <main className="page">
      <Link to={`/loans/${id}`}>← Kembali ke pinjaman</Link>
      <h1>Pelunasan Dipercepat</h1>

      {screen.kind === "loading" && (
        <section className="breakdown" role="status" aria-busy="true" aria-label="Memuat rincian">
          <div className="breakdown-row"><span className="skeleton" /></div>
          <div className="breakdown-row"><span className="skeleton" /></div>
          <div className="breakdown-row"><span className="skeleton" /></div>
          <div className="breakdown-row"><span className="skeleton" /></div>
        </section>
      )}

      {screen.kind === "notFound" && <p role="alert" className="error">Pinjaman tidak ditemukan.</p>}
      {screen.kind === "inactive" && <p role="alert" className="error">Pinjaman ini sudah tidak aktif.</p>}

      {screen.kind === "failed" && (
        <>
          <p role="alert" className="error">Gagal memuat. Coba lagi.</p>
          <button
            type="button"
            onClick={() => {
              if (screen.retry === "confirm") {
                void confirm(screen);
                return;
              }
              setReload((value) => value + 1);
            }}
          >
            Coba lagi
          </button>
        </>
      )}

      {quoteView && (
        <>
          <p>
            Pinjaman {quoteView.loan.id} · Rekening tujuan dana: {quoteView.loan.borrower.bankName}{" "}
            {maskAccount(quoteView.loan.borrower.bankAccountNumber)}
          </p>
          <Breakdown quote={quoteView.quote} />
          <p>Berlaku sampai {formatTimeWib(quoteView.quote.validUntil)} WIB hari ini</p>
          {screen.kind === "expired" ? (
            <>
              <p role="alert" className="error">Penawaran sudah kedaluwarsa.</p>
              <button type="button" onClick={() => setReload((value) => value + 1)}>Hitung ulang</button>
            </>
          ) : screen.kind === "confirmed" ? (
            <section className="va-card" aria-label="Virtual account">
              <span>Nomor virtual account</span>
              <strong>{screen.confirmation.virtualAccountNumber}</strong>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  void navigator.clipboard.writeText(screen.confirmation.virtualAccountNumber).catch(() => undefined);
                }}
              >
                Salin
              </button>
              <span>{formatRupiah(screen.confirmation.amount)}</span>
            </section>
          ) : (
            <button type="button" disabled={screen.kind === "confirming"} onClick={() => void confirm(quoteView)}>
              Konfirmasi pelunasan
            </button>
          )}
        </>
      )}
    </main>
  );
}

function Breakdown({ quote }: { quote: EarlyRepaymentQuote }) {
  return (
    <section className="breakdown" aria-label="Rincian pelunasan">
      <ul>
        <Row label="Sisa pokok" value={formatRupiah(quote.outstandingPrincipal)} />
        {quote.overdueInterest > 0 && <Row label="Bunga terlambat" value={formatRupiah(quote.overdueInterest)} />}
        <Row label={`Bunga berjalan (${quote.accruedInterestDays} hari)`} value={formatRupiah(quote.accruedInterest)} />
        {quote.lateFees > 0 && <Row label="Denda" value={formatRupiah(quote.lateFees)} />}
        <Row label="Biaya pelunasan" value={quote.earlyRepaymentFee === 0 ? "Gratis" : formatRupiah(quote.earlyRepaymentFee)} />
        <Row label="Total pelunasan" value={formatRupiah(quote.total)} total />
      </ul>
    </section>
  );
}

function Row({ label, value, total }: { label: string; value: string; total?: boolean }) {
  return (
    <li className={total ? "breakdown-row total" : "breakdown-row"}>
      <span>{label}</span>
      <span>{value}</span>
    </li>
  );
}
