import { promises as fs, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { FundRecord } from "./funds";

const tanker = {
  sponsor: "BracketDex", category: "in_kind", title: "Water tanker", title_mr: "पाण्याचा टँकर",
  amount_paise: null, proof_url: "", published: true
} as const;

const initial: FundRecord[] = [
  {
    ...tanker, id: "730fd02f-420b-43d1-ad9f-7ff0fa861285", date: "2026-11-24", planned: false,
    note: "BracketDex arranged a water tanker for GreenPune.",
    note_mr: "ब्रॅकेटडेक्सने ग्रीनपुणेसाठी पाण्याच्या टँकरची व्यवस्था केली."
  },
  {
    ...tanker, id: "89ea8482-c609-48b9-8e51-525832389e2f", date: "2027-01-05", planned: true,
    note: "To mark the birthday of the founder of BracketDex.",
    note_mr: "ब्रॅकेटडेक्सच्या संस्थापकांच्या वाढदिवसानिमित्त."
  }
];

const localFile = path.join(process.cwd(), "data", "funds.local.json");
const table = "fund_records";

function fundClient() {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
    return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }
  if (process.env.NODE_ENV === "production" || SUPABASE_URL || SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Missing Supabase configuration for fund records.");
  }
  return null;
}

// Local development only. Next's development trace can embed the raw result
// of an awaited file read in the page, including any private drafts.
function readLocal(): FundRecord[] {
  try {
    return JSON.parse(readFileSync(localFile, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return initial;
  }
}

async function readRecords(includeDrafts: boolean): Promise<FundRecord[]> {
  const client = fundClient();
  if (!client) return readLocal().filter(record => includeDrafts || record.published);
  // A partial ledger would give an incorrect balance. Read past the API row cap.
  const rows: FundRecord[] = [];
  while (true) {
    const query = client.from(table)
      .select("id,date,category,sponsor,title,title_mr,note,note_mr,amount_paise,proof_url,planned,published", { count: "exact" });
    if (!includeDrafts) query.eq("published", true);
    const { data, count, error } = await query.order("id").range(rows.length, rows.length + 999);
    if (error) throw error;
    rows.push(...data);
    if (count !== null && rows.length === count) return rows;
    if (!data.length || count === null) throw new Error("Incomplete fund records.");
  }
}

export async function listFunds(includeDrafts = false): Promise<FundRecord[] | null> {
  try {
    const records = await readRecords(includeDrafts);
    return records.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  } catch (error) {
    console.error("Fund records unavailable:", error);
    return null;
  }
}

let localWrite = Promise.resolve();

export async function saveFundRecord(record: FundRecord) {
  const client = fundClient();
  if (client) {
    const { error } = await client.from(table).upsert(record);
    if (error) throw error;
    return;
  }
  const write = localWrite.then(async () => {
    const records = readLocal().filter(item => item.id !== record.id);
    await fs.mkdir(path.dirname(localFile), { recursive: true });
    await fs.writeFile(localFile + ".tmp", JSON.stringify([...records, record], null, 2));
    await fs.rename(localFile + ".tmp", localFile);
  });
  localWrite = write.catch(() => {});
  return write;
}
