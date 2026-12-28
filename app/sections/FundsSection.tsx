"use client";

import { useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronDown, FileText, HandHeart, Users } from "lucide-react";
import { categories, formatFundDate, formatMoney, summarizeFunds, type Category, type FundRecord } from "@/lib/funds";
import type { Language } from "@/lib/site-content";
import styles from "./funds.module.css";

const copy = {
  en: {
    title: "Proof of Funds", intro: "Contributions, expenses and in-kind support for GreenPune.",
    allYears: "All years", allNames: "All partners", partners: "Supported by",
    all: "All records", in_kind: "In-kind support", contribution: "Contributions", expense: "Expenses",
    completed: "Completed", planned: "Planned", status: "Activity overview", records: "Records",
    cash: "Cash received", spent: "Total spent", balance: "Net cash flow", value: "Reported in-kind value",
    kindNote: "Goods and services are recorded separately from cash.",
    planNote: "Planned items are excluded from financial totals.",
    proof: "View proof", details: "Financial records", empty: "No records match these filters.",
    error: "Records are temporarily unavailable. Please try again later."
  },
  mr: {
    title: "निधीचा हिशोब", intro: "ग्रीनपुणेसाठी मिळालेल्या देणग्या, खर्च आणि वस्तुरूप मदत.",
    allYears: "सर्व वर्षे", allNames: "सर्व सहकारी", partners: "सहयोग",
    all: "सर्व नोंदी", in_kind: "वस्तुरूप मदत", contribution: "देणग्या", expense: "खर्च",
    completed: "पूर्ण", planned: "नियोजित", status: "नोंदींचा आढावा", records: "नोंदी",
    cash: "प्राप्त निधी", spent: "एकूण खर्च", balance: "निव्वळ रक्कम", value: "नोंदवलेल्या वस्तुरूप मदतीचे मूल्य",
    kindNote: "वस्तू आणि सेवांची नोंद रोख रकमेपासून वेगळी केली जाते.",
    planNote: "नियोजित नोंदींचा आर्थिक हिशोबात समावेश नाही.",
    proof: "पुरावा पहा", details: "आर्थिक नोंदी", empty: "या निवडीनुसार नोंदी नाहीत.",
    error: "नोंदी सध्या उपलब्ध नाहीत. कृपया नंतर पुन्हा प्रयत्न करा."
  }
};

function Sponsor({ name }: { name: string }) {
  return name.toLowerCase() === "bracketdex"
    ? <a href="https://www.bracketdex.com/" target="_blank" rel="noopener noreferrer">
        BracketDex <ArrowUpRight size={17} aria-hidden="true" />
      </a>
    : <span>{name}</span>;
}

function Overview({ items, lang }: { items: FundRecord[]; lang: Language }) {
  const t = copy[lang];
  const money = (amount: number) => formatMoney(amount, lang === "mr");
  const { planned, received, spent, balance, inKind, knownValue, valued } = summarizeFunds(items);
  const completed = items.length - planned;
  const sponsors = [...new Set(items.filter(item => item.category !== "expense").map(item => item.sponsor))];
  const hasCash = received > 0 || spent > 0;
  const hasInKind = items.some(item => item.category === "in_kind");
  const metrics = [
    { label: t.cash, amount: received, color: "var(--complete)" },
    { label: t.spent, amount: spent, color: "#b65a32" },
    { label: t.balance, amount: balance, color: balance < 0 ? "#b65a32" : "#226483" }
  ];

  return (
    <section className={styles.summary} aria-label={t.status}>
      <div className={styles.overview}>
        <div className={styles.chart}>
          <div className={styles.donut} style={{
            background: `conic-gradient(var(--complete) ${100 * completed / items.length}%, var(--planned) 0)`
          }}>
            <div><b>{items.length}</b>{t.records}</div>
          </div>
          <div className={styles.legend}>
            <h2>{t.status}</h2>
            <div><i />{t.completed}<strong>{completed}</strong></div>
            <div><i />{t.planned}<strong>{planned}</strong></div>
          </div>
        </div>
        <div className={styles.support}>
          {sponsors.length > 0 && <>
            <h2><HandHeart size={19} aria-hidden="true" />{t.partners}</h2>
            <div className={styles.names}>
              {sponsors.map(name => <Sponsor name={name} key={name} />)}
            </div>
          </>}
          {valued > 0 && <p>{t.value} ({valued}/{inKind}): <strong>{money(knownValue)}</strong></p>}
          {hasInKind && <p>{t.kindNote}</p>}
          {(hasCash || !hasInKind) && planned > 0 && <p>{t.planNote}</p>}
          {!sponsors.length && !planned && <h2>{t.expense}</h2>}
        </div>
      </div>
      {hasCash && (
        <dl className={styles.metrics}>
          {metrics.map(({ label, amount, color }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{money(amount)}</dd>
              <div aria-hidden="true"><i style={{
                width: `${100 * Math.abs(amount) / Math.max(received, spent)}%`, background: color
              }} /></div>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export function FundsSection({ records, lang }: { records: FundRecord[] | null; lang: Language }) {
  const t = copy[lang];
  const marathi = lang === "mr";
  const [year, setYear] = useState("");
  const [partner, setPartner] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const years = [...new Set(records?.map(item => item.date.slice(0, 4)))];
  const names = [...new Set(records?.map(item => item.sponsor))].sort();
  const items = (records ?? []).filter(item => (!year || item.date.startsWith(year)) && (!partner || item.sponsor === partner));
  const visible = items.filter(item => category === "all" || category === item.category);

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.heading}>
          <div><h1>{t.title}</h1><p>{t.intro}</p></div>
          {!!records?.length && <div className={styles.filters}>
            <label>
              <Users size={16} aria-hidden="true" />
              <select aria-label={t.allNames} value={partner} onChange={e => setPartner(e.target.value)}>
                <option value="">{t.allNames}</option>
                {names.map(name => <option key={name}>{name}</option>)}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </label>
            <label>
              <CalendarDays size={16} aria-hidden="true" />
              <select aria-label={t.allYears} value={year} onChange={e => setYear(e.target.value)}>
                <option value="">{t.allYears}</option>
                {years.map(y => <option key={y}>{y}</option>)}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </label>
          </div>}
        </header>
        {items.length > 0 && <Overview items={items} lang={lang} />}
        <section className={styles.details}>
          <h2>{t.details}</h2>
          {!!records?.length && <div className={styles.tabs} role="group" aria-label={t.details}>
            {(["all", ...categories] as const).map(key => (
              <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}>
                {t[key]}
              </button>
            ))}
          </div>}
          <div aria-live="polite">
            {!visible.length && <p className={styles.empty}>{records === null ? t.error : t.empty}</p>}
            {visible.map(item => (
              <article key={item.id} className={styles.row}>
                <div className={styles.when}>
                  <time dateTime={item.date}>{formatFundDate(item.date, marathi)}</time>
                  <span className={item.planned ? styles.planned : styles.completed}>
                    {item.planned ? t.planned : t.completed}
                  </span>
                </div>
                <div className={styles.description}>
                  <h3>{marathi && item.title_mr ? item.title_mr : item.title}</h3>
                  <p>{marathi && item.note_mr ? item.note_mr : item.note}</p>
                </div>
                <div className={styles.partner}><Sponsor name={item.sponsor} /></div>
                <div className={styles.value}>
                  {item.amount_paise !== null && <strong>{formatMoney(item.amount_paise, marathi)}</strong>}
                  {t[item.category]}
                  {item.proof_url && <a href={item.proof_url} target="_blank" rel="noopener noreferrer">
                    <FileText size={14} aria-hidden="true" />{t.proof}
                  </a>}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
