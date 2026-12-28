"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";
import { formatFundDate, formatMoney, type FundRecord } from "@/lib/funds";
import { saveFund } from "./actions";
import styles from "./funds-manager.module.css";

export function FundsManager({ records }: { records: FundRecord[] }) {
  const [editor, setEditor] = useState<{ id: string; record?: FundRecord } | null>(null);
  const [inKind, setInKind] = useState(true);
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [pending, startTransition] = useTransition();
  const entry = editor?.record;

  function edit(record?: FundRecord) {
    setResult(undefined);
    setInKind(!record || record.category === "in_kind");
    setEditor({ id: record?.id ?? crypto.randomUUID(), record });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const response = await saveFund(form);
      setResult(response);
      if (response.ok) setEditor(null);
    });
  }

  return (
    <div className={styles.manager}>
      {editor ? (
        <form key={editor.id} onSubmit={submit} className="admin-event-form">
          <input type="hidden" name="id" value={editor.id} />
          <h3>{entry ? "Edit record" : "New record"}</h3>
          <fieldset disabled={pending} className="admin-form-grid">
            <label>Type
              <select name="category" defaultValue={entry?.category ?? "in_kind"}
                onChange={event => setInKind(event.target.value === "in_kind")}>
                <option value="in_kind">In-kind support</option>
                <option value="contribution">Cash contribution</option>
                <option value="expense">Expense</option>
              </select>
            </label>
            <label>{inKind ? "Value in INR (optional, excluded from cash)" : "Amount in INR"}
              <input type="number" inputMode="decimal" step="0.01" min="0.01" max="999999999.99"
                name="amount" required={!inKind} defaultValue={entry?.amount_paise ? entry.amount_paise / 100 : ""} />
            </label>
            <label>Date
              <input type="date" name="date" required defaultValue={entry?.date} />
            </label>
            <label>Sponsor or payee (public name)
              <input name="sponsor" required maxLength={80} defaultValue={entry?.sponsor} />
            </label>
            <label>Title
              <input name="title" required maxLength={100} defaultValue={entry?.title} />
            </label>
            <label>Marathi title (optional)
              <input name="title_mr" maxLength={100} defaultValue={entry?.title_mr} />
            </label>
            <label>Public note (optional)
              <textarea name="note" rows={2} maxLength={300} defaultValue={entry?.note} />
            </label>
            <label>Marathi note (optional)
              <textarea name="note_mr" rows={2} maxLength={300} defaultValue={entry?.note_mr} />
            </label>
            <label className={styles.full}>Public proof or receipt link (optional, remove private details first)
              <input type="url" name="proof_url" maxLength={2048} placeholder="https://" defaultValue={entry?.proof_url} />
            </label>
            <label>Status
              <select name="status" defaultValue={entry && !entry.planned ? "completed" : "planned"}>
                <option value="planned">Planned (excluded from totals)</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label>Visibility
              <select name="visibility" defaultValue={entry?.published ? "public" : "draft"}>
                <option value="draft">Private draft</option>
                <option value="public">Published</option>
              </select>
            </label>
          </fieldset>
          <div className={styles.buttons}>
            <button type="submit" disabled={pending}>{pending ? "Saving..." : "Save record"}</button>
            <button type="button" disabled={pending} onClick={() => { setEditor(null); setResult(undefined); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <button type="button" className="admin-link-button" onClick={() => edit()}><Plus size={16} /> Add record</button>
          {records.map(item => (
            <div key={item.id} className={styles.row}>
              <div><strong>{item.title}</strong><br />{item.sponsor} · {formatFundDate(item.date)}</div>
              <div>{item.planned ? "Planned" : "Completed"} · {item.published ? "Published" : "Draft"}</div>
              <div>{item.category === "in_kind" ? "In-kind" : item.category === "expense" ? "Expense" : "Contribution"}
                {item.amount_paise !== null && " · " + formatMoney(item.amount_paise)}</div>
              <button type="button" className="admin-ghost-button" onClick={() => edit(item)}
                aria-label={`Edit ${item.title}, ${formatFundDate(item.date)}`} title="Edit record"><Pencil size={16} /></button>
            </div>
          ))}
        </>
      )}
      {result && <p role="status" className={result.ok ? styles.success : "admin-error"}>{result.message}</p>}
    </div>
  );
}
