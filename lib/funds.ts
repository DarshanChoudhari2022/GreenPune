export const categories = ["in_kind", "contribution", "expense"] as const;
export type Category = (typeof categories)[number];

export interface FundRecord {
  id: string;
  date: string;
  category: Category;
  sponsor: string;
  title: string;
  title_mr: string;
  note: string;
  note_mr: string;
  amount_paise: number | null;
  proof_url: string;
  planned: boolean;
  published: boolean;
}

export function formatMoney(paise: number, marathi = false) {
  return (paise / 100).toLocaleString(marathi ? "mr-IN" : "en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: paise % 100 ? 2 : 0
  });
}

export function formatFundDate(date: string, marathi = false) {
  return new Intl.DateTimeFormat(marathi ? "mr-IN" : "en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
  }).format(new Date(date));
}

export function summarizeFunds(records: FundRecord[]) {
  let received = 0;
  let spent = 0;
  let planned = 0;
  let inKind = 0;
  let knownValue = 0;
  let valued = 0;
  for (const item of records) {
    if (item.planned) {
      planned++;
    } else if (item.category === "in_kind") {
      inKind++;
      if (item.amount_paise !== null) {
        valued++;
        knownValue += item.amount_paise;
      }
    } else if (item.category === "contribution") {
      received += item.amount_paise!;
    } else {
      spent += item.amount_paise!;
    }
  }
  return { received, spent, balance: received - spent, planned, inKind, knownValue, valued };
}

export function parseFundRecord(form: FormData, id: string): FundRecord {
  const read = (key: string, max: number) => {
    const value = String(form.get(key) ?? "").trim();
    if (value.length > max) throw new Error("A field exceeds its character limit.");
    return value;
  };
  const date = read("date", 10);
  const category = read("category", 16) as Category;
  const title = read("title", 100);
  const sponsor = read("sponsor", 80);
  const status = read("status", 12);
  const visibility = read("visibility", 12);
  const amount = read("amount", 14);
  const proof_url = read("proof_url", 2048);
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) ||
      !categories.includes(category) || !["planned", "completed"].includes(status) ||
      !["draft", "public"].includes(visibility)) throw new Error("Invalid record settings.");
  if (!title || !sponsor) throw new Error("Enter a title and a public sponsor or payee name.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date) throw new Error("Enter a valid date.");
  if (status === "completed" && date > new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" })) {
    throw new Error("Future records must be marked as planned.");
  }
  if (amount || category !== "in_kind") {
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      throw new Error("Enter a positive INR amount, up to 9 digits and 2 decimal places.");
    }
  }
  if (proof_url) {
    const url = URL.canParse(proof_url) ? new URL(proof_url) : null;
    if (!url || url.protocol !== "https:" || url.username || url.password) {
      throw new Error("Proof must be a public HTTPS link without sign-in details.");
    }
  }
  return {
    id, date, category, sponsor, title, title_mr: read("title_mr", 100),
    note: read("note", 300), note_mr: read("note_mr", 300),
    amount_paise: amount ? Math.round(Number(amount) * 100) : null,
    proof_url, planned: status === "planned", published: visibility === "public"
  };
}
