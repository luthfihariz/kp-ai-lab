const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const shortDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatRupiah(amount: number): string {
  return rupiah.format(amount);
}

export function formatDate(isoDate: string): string {
  return shortDate.format(new Date(isoDate));
}

const wibClock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Jakarta",
});

export function maskAccount(bankAccountNumber: string): string {
  return `****${bankAccountNumber.slice(-4)}`;
}

export function formatTimeWib(validUntil: string): string {
  const parts = wibClock.formatToParts(new Date(validUntil));
  const hour = parts.find((part) => part.type === "hour")?.value ?? "";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "";
  return `${hour}:${minute}`;
}

export const loanStatusLabel: Record<string, string> = {
  ACTIVE: "Aktif",
  PAID_OFF: "Lunas",
  CANCELLED: "Dibatalkan",
};

export const installmentStatusLabel: Record<string, string> = {
  PAID: "Dibayar",
  UNPAID: "Belum dibayar",
  CANCELLED: "Dibatalkan",
};
