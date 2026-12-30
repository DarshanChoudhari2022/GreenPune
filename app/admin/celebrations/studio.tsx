"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Cake, Heart, Save, Search } from "lucide-react";
import { CelebrationFields } from "@/app/components/CelebrationFields";
import { nextDate, type Celebration, type Occasion } from "@/lib/celebrations";
import { Preview } from "./preview";
import styles from "./studio.module.css";

type Volunteer = {
  id: string; name: string; eventId: string; phone: string; birthDate: string; anniversaryDate: string;
};

function upcoming(person: Volunteer, today: string) {
  const birthday = nextDate(person.birthDate, today);
  const anniversary = nextDate(person.anniversaryDate, today);
  const occasion: Occasion = anniversary && (!birthday || anniversary < birthday) ? "anniversary" : "birthday";
  return { occasion, date: occasion === "anniversary" ? anniversary : birthday };
}

const dateLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const api = (id: string) => "/api/admin/celebrations/" + encodeURIComponent(id);
const directoryBatchSize = 40;

export function Studio({ volunteers, requestedId, requestedOccasion, today }: {
  volunteers: Volunteer[]; requestedId?: string; requestedOccasion?: Occasion; today: string;
}) {
  const [people, setPeople] = useState(volunteers);
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("all");
  const [limit, setLimit] = useState(directoryBatchSize);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [details, setDetails] = useState<Celebration>();
  const [loadingError, setLoadingError] = useState("");
  const [retry, setRetry] = useState(0);

  const sorted = useMemo(() => people.map(p => ({ ...p, ...upcoming(p, today) }))
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || a.name.localeCompare(b.name)), [people, today]);
  const [id, setId] = useState(() => sorted.find(p => p.id === requestedId)?.id ?? sorted[0].id);
  const selected = sorted.find(person => person.id === id)!;
  const visible = useMemo(() => sorted.filter(person => {
    const days = (Date.parse(person.date) - Date.parse(today)) / 86400000;
    const match = [person.name, person.phone, person.eventId].join(" ").toLowerCase().includes(search.trim().toLowerCase());
    return match && (period === "all" || (period === "today" && days === 0) ||
      (period === "month" && days >= 0 && days < 30) || (period === "missing" && !person.date));
  }), [sorted, today, search, period]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingError("");
    fetch(api(id), { cache: "no-store", signal: controller.signal }).then(async response => {
      const body = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(body.message);
      setDetails(body.details);
    }).catch(error => {
      if (!controller.signal.aborted) setLoadingError(error.message || "Could not load the volunteer.");
    });
    return () => controller.abort();
  }, [id, retry]);

  function select(next: string) {
    if (next === id || busy || saving || (dirty && !confirm("Discard unsaved changes?"))) return;
    setDetails(undefined);
    setDirty(false);
    setStatus("");
    setErrors({});
    setId(next);
    const url = new URL(window.location.href);
    url.searchParams.set("id", next);
    url.searchParams.delete("occasion");
    window.history.replaceState(null, "", url);
  }

  function editText(key: keyof Celebration, value: string) {
    if (!details) return;
    setDetails({ ...details, [key]: value });
    setDirty(true);
    setStatus("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!details || busy || saving) return;
    setSaving(true);
    setErrors({});
    setStatus("");
    try {
      const response = await fetch(api(id), {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(details)
      });
      const body = await response.json();
      if (!response.ok) {
        setErrors(body.errors ?? {});
        setStatus(body.message || "Could not save changes.");
        return;
      }
      const next: Celebration = body.details;
      setDetails(next);
      setDirty(false);
      setPeople(current => current.map(person => person.id === id ? {
        ...person, birthDate: next.birthDate, anniversaryDate: next.anniversaryDate
      } : person));
      setStatus("Volunteer details saved.");
    } catch {
      setStatus("Changes were not saved. Please retry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.workspace}>
      <aside className={styles.directory}>
        <h2>Volunteers <small>{visible.length}</small></h2>
        <div className={styles.search}>
          <Search aria-hidden="true" />
          <input aria-label="Find a volunteer" type="search" placeholder="Name, phone or event"
            value={search} onChange={event => { setSearch(event.target.value); setLimit(directoryBatchSize); }} />
        </div>
        <select aria-label="Date filter" value={period} onChange={event => { setPeriod(event.target.value); setLimit(directoryBatchSize); }}>
          <option value="all">All volunteers</option>
          <option value="today">Today</option>
          <option value="month">Next 30 days</option>
          <option value="missing">No dates added</option>
        </select>
        <div className={styles.people}>
          {visible.length === 0 && <p>No matching volunteers.</p>}
          {visible.slice(0, limit).map(person => (
            <button key={person.id} aria-pressed={person.id === id} disabled={busy || saving}
              onClick={() => select(person.id)}>
              <strong>{person.name}</strong>
              <small>{person.phone} · {person.eventId}</small>
              {person.date && <span>
                {person.occasion === "birthday" ? <Cake /> : <Heart />}
                {person.occasion === "birthday" ? "Birthday" : "Anniversary"} · {person.date === today ? "Today" : dateLabel.format(new Date(person.date))}
              </span>}
            </button>
          ))}
          {limit < visible.length && (
            <button onClick={() => setLimit(count => count + directoryBatchSize)}>Show more volunteers</button>
          )}
        </div>
      </aside>
      {loadingError ? <div role="alert"><p>{loadingError}</p><button onClick={() => setRetry(retry + 1)}>Retry</button></div> :
        !details ? <p role="status">Loading volunteer...</p> : <>
          <form className={styles.editor} onSubmit={save}>
            <header>
              <h2>{selected.name}</h2>
              <p>{selected.phone} · {selected.eventId}</p>
            </header>
            <CelebrationFields value={details} admin disabled={saving} errors={errors} onPreparing={setBusy}
              onChange={change => {
                setDetails(previous => typeof change === "function" ? change(previous ?? details) : change);
                setDirty(true);
                setStatus("");
              }} />
            <h3>Poster details</h3>
            {([
              ["displayName", "Display name", selected.name],
              ["coupleNames", "Couple names", "First name & second name"],
              ["title", "Title", "युवा उद्योजक"],
              ["organization", "Organization", "Organization name"],
              ["website", "Website", "example.com"]
            ] as const).map(([key, label, placeholder]) => (
              <label key={key} className={styles.input}>
                {label}
                <input disabled={saving} name={key} value={details[key]} maxLength={key === "website" ? 150 : key === "coupleNames" ? 120 : 80}
                  placeholder={placeholder} onChange={e => editText(key, e.target.value)} />
                {errors[key] && <small role="alert">{errors[key]}</small>}
              </label>
            ))}
            <button type="submit" disabled={!dirty || busy || saving} className={styles.primary}>
              <Save />{saving ? "Saving..." : "Save changes"}
            </button>
            {status && <p role={dirty ? "alert" : "status"}>{status}</p>}
          </form>
          <Preview key={id} details={details} name={selected.name}
            initial={(id === requestedId && requestedOccasion) || selected.occasion}
            saved={!dirty && !busy && !saving} saving={saving} onCaption={editText} />
        </>}
    </div>
  );
}
