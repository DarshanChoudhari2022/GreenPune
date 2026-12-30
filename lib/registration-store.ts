import { promises as fs, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { blankCelebration, type Celebration } from "./celebrations";
import { celebrationColumns } from "./celebration-input";

export type RegistrationRecord = {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  address: string;
  canBringTree: "yes" | "no";
  createdAt: string;
  answers?: Record<string, string>;
  birthDate?: string;
  anniversaryDate?: string;
};

type RegistrationRow = {
  id: string; event_id: string; name: string; phone: string; address: string;
  can_bring_tree: boolean; created_at: string; birth_date?: string; anniversary_date?: string;
};

const entryColumns = "id,event_id,name,phone,address,can_bring_tree,created_at";

function fromRow(row: RegistrationRow): RegistrationRecord {
  const canBringTree = row.can_bring_tree ? "yes" : "no";
  return {
    id: row.id, eventId: row.event_id, name: row.name, phone: row.phone,
    address: row.address, createdAt: row.created_at, canBringTree,
    answers: { canBringTree }, birthDate: row.birth_date, anniversaryDate: row.anniversary_date
  };
}

type StoredRecord = Omit<RegistrationRecord, "id"> & { id?: string; celebration?: Celebration };
const fallbackPath = path.join(process.cwd(), "data", "registrations.json");
const table = process.env.SUPABASE_TABLE || "event_registrations";

function cloud() {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (url && key) return createClient(url, key).from(table);
  if (url || key || process.env.NODE_ENV === "production") throw new Error("Registration storage is not configured.");
  return null;
}

function localRecords(): StoredRecord[] {
  try {
    return JSON.parse(readFileSync(fallbackPath, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

// Old local rows have no UUID. They are append-only, so retain their original index.
const localId = (record: StoredRecord, index: number) => record.id || "local-" + index;
let pending = Promise.resolve();
function changeLocal(change: (rows: StoredRecord[]) => void) {
  const write = pending.then(async () => {
    const rows = localRecords();
    change(rows);
    await fs.mkdir(path.dirname(fallbackPath), { recursive: true });
    await fs.writeFile(fallbackPath + ".tmp", JSON.stringify(rows, null, 2));
    await fs.rename(fallbackPath + ".tmp", fallbackPath);
  });
  pending = write.catch(() => {});
  return write;
}

export async function registrationCount() {
  const db = cloud();
  if (!db) return localRecords().length;
  const { count, error } = await db.select("id", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

export async function hasRegistration(eventId: string, phone: string) {
  const db = cloud();
  if (!db) return localRecords().some(row => row.eventId === eventId && row.phone.replace(/\s+/g, "") === phone);
  const { data, error } = await db.select("id").eq("event_id", eventId).eq("phone", phone).limit(1);
  if (error) throw error;
  return data.length > 0;
}

export async function saveRegistration(record: Omit<RegistrationRecord, "id">, details: Celebration) {
  const db = cloud();
  const withDetails = !!(details.birthDate || details.anniversaryDate || details.photo || details.couplePhoto || details.permission);
  if (!db) return changeLocal(rows => {
    rows.push({ ...record, id: randomUUID(), celebration: withDetails ? details : undefined });
  });
  const { error } = await db.insert({
    event_id: record.eventId, name: record.name, phone: record.phone, address: record.address,
    can_bring_tree: record.canBringTree === "yes", created_at: record.createdAt,
    ...(withDetails ? celebrationColumns(details) : {})
  });
  if (error) throw error;
}

function listLocal(withDates = false) {
  return localRecords().map((row, index) => {
    const { celebration, ...record } = row;
    return {
      ...record, id: localId(row, index),
      answers: record.answers || { canBringTree: record.canBringTree || "no" },
      ...(withDates && { birthDate: celebration?.birthDate, anniversaryDate: celebration?.anniversaryDate })
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
}

export const registrationsPageSize = 25;

export async function registrationPage(page: number) {
  const db = cloud();
  const start = (page - 1) * registrationsPageSize;
  if (!db) {
    const rows = listLocal();
    return { entries: rows.slice(start, start + registrationsPageSize), total: rows.length };
  }
  const { count, error } = await db.select("id", { head: true, count: "exact" });
  if (error) throw error;
  const total = count ?? 0;
  if (start >= total) return { entries: [], total };
  const result = await db.select(entryColumns).order("created_at", { ascending: false }).order("id")
    .range(start, start + registrationsPageSize - 1).returns<RegistrationRow[]>();
  if (result.error) throw result.error;
  return { entries: result.data.map(fromRow), total };
}

export async function saplingVolunteerCount() {
  const db = cloud();
  if (!db) return localRecords().filter(row => row.canBringTree === "yes" || row.answers?.canBringTree === "yes").length;
  const { count, error } = await db.select("id", { head: true, count: "exact" }).eq("can_bring_tree", true);
  if (error) throw error;
  return count ?? 0;
}

type BirthdayRow = { id: string; name: string; phone: string; birthDate: string };

export async function listBirthdayRecords(): Promise<BirthdayRow[]> {
  const db = cloud();
  if (!db) return listLocal(true).flatMap(({ id, name, phone, birthDate }) =>
    birthDate ? [{ id, name, phone, birthDate }] : []
  );
  const birthdays: BirthdayRow[] = [];
  while (true) {
    const { data, count, error } = await db.select("id,name,phone,birth_date", { count: "exact" })
      .not("birth_date", "is", null).order("created_at", { ascending: false }).order("id")
      .range(birthdays.length, birthdays.length + 999);
    if (error) throw error;
    birthdays.push(...data.map(({ id, name, phone, birth_date }) => ({ id, name, phone, birthDate: birth_date })));
    if (!data.length || birthdays.length >= (count ?? Infinity)) return birthdays;
  }
}

type CelebrationVolunteer = { id: string; eventId: string; name: string; phone: string; birthDate: string; anniversaryDate: string };

export async function listCelebrationVolunteers(): Promise<CelebrationVolunteer[]> {
  const db = cloud();
  if (!db) return listLocal(true).map(({ id, eventId, name, phone, birthDate, anniversaryDate }) => ({
    id, eventId, name, phone, birthDate: birthDate || "", anniversaryDate: anniversaryDate || ""
  }));
  const records: CelebrationVolunteer[] = [];
  while (true) {
    const { data, error, count } = await db.select("id,event_id,name,phone,birth_date,anniversary_date", { count: "exact" })
      .order("created_at", { ascending: false }).order("id")
      .range(records.length, records.length + 999);
    if (error) throw error;
    records.push(...data.map(row => ({
      id: row.id, eventId: row.event_id, name: row.name, phone: row.phone,
      birthDate: row.birth_date ?? "", anniversaryDate: row.anniversary_date ?? ""
    })));
    if (!data.length || records.length >= (count ?? Infinity)) return records;
  }
}

export async function getCelebration(id: string): Promise<Celebration | null> {
  const db = cloud();
  if (!db) {
    const row = localRecords().find((item, i) => localId(item, i) === id);
    return row ? { ...blankCelebration, ...row.celebration } : null;
  }
  const { data, error } = await db.select("birth_date,anniversary_date,celebration").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? {
    ...blankCelebration, ...data.celebration,
    birthDate: data.birth_date ?? "", anniversaryDate: data.anniversary_date ?? ""
  } : null;
}

export async function updateCelebration(id: string, details: Celebration) {
  const db = cloud();
  if (!db) return changeLocal(rows => {
    const row = rows.find((item, i) => localId(item, i) === id);
    if (!row) throw new Error("Registration not found.");
    row.celebration = details;
  });
  const { error } = await db.update(celebrationColumns(details)).eq("id", id).select("id").single();
  if (error) throw error;
}

