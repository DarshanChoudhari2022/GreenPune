import { redirect } from "next/navigation";
import Link from "next/link";
import { Cake, ChevronLeft, ChevronRight } from "lucide-react";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getCurrentEvent, listEvents } from "@/lib/event-store";
import { listBirthdayRecords, registrationPage, registrationsPageSize, saplingVolunteerCount } from "@/lib/registration-store";
import { indiaToday } from "@/lib/celebrations";
import { MonthlyBirthdays } from "./monthly-birthdays";
import { listQuestions } from "@/lib/questions-store";
import { listGalleryImages } from "@/lib/gallery-store";
import { listFunds } from "@/lib/funds-store";
import { FundsManager } from "./funds-manager";
import { logoutAdmin } from "./actions";
import { EventForm } from "./event-form";
import { QuestionsEditor } from "./questions-editor";
import { GalleryManager } from "./gallery-manager";
import { CollapsiblePanel } from "./collapsible-panel";
import { type EventItem } from "@/lib/events";
import styles from "./entries.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false }
};

const receivedDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata"
});
const entriesHref = (page: number) => ({ pathname: "/admin", query: { page }, hash: "entries" });

const blankEvent: EventItem = {
  id: "",
  title: "",
  titleEnglish: "",
  titleDevanagari: "",
  organizer: "",
  organizerEnglish: "",
  date: "",
  dateLabel: "",
  dateLabelEnglish: "",
  location: "",
  locationEnglish: "",
  theme: "",
  themeEnglish: "",
  summary: "",
  summaryMarathi: "",
  status: "open"
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  const value = Number((await searchParams).page);
  const page = Number.isSafeInteger(value) && value > 0 && value <= 10000000 ? value : 1;
  const [registrations, birthdays, bringTreeCount, events, currentEvent, questions, images, funds] = await Promise.all([
    registrationPage(page).catch(() => null),
    listBirthdayRecords().catch(() => null),
    saplingVolunteerCount().catch(() => null),
    listEvents(),
    getCurrentEvent(),
    listQuestions(),
    listGalleryImages(),
    listFunds(true)
  ]);
  const pages = Math.max(1, Math.ceil((registrations?.total ?? 0) / registrationsPageSize));
  if (registrations && page > pages) redirect(`/admin?page=${pages}#entries`);

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div>
          <p className="admin-kicker">GreenPune Admin</p>
          <h1>Dashboard</h1>
          <p>Manage registrations, events, funds and gallery updates.</p>
        </div>
        <form action={logoutAdmin}>
          <button className="admin-ghost-button" type="submit">
            Logout
          </button>
        </form>
      </header>

      <MonthlyBirthdays registrations={birthdays} today={indiaToday()} />

      <section className={`admin-stats ${styles.stats}`}>
        <article>
          <span>Total registrations</span>
          <strong>{registrations?.total ?? "Unavailable"}</strong>
        </article>
        <article>
          <span>Can bring saplings</span>
          <strong>{bringTreeCount ?? "Unavailable"}</strong>
        </article>
        <article>
          <span>Published events</span>
          <strong>{events.length}</strong>
        </article>
      </section>

      <CollapsiblePanel kicker="Contributions and expenses" title="Proof of Funds"
        defaultExpanded={false}
        action={<a href="/proof-of-funds" className="admin-link-button" target="_blank" rel="noopener">View public page</a>}
      >
        {funds ? <FundsManager records={funds} /> : (
          <p className="admin-error">Records unavailable. Check the Supabase connection and run the fund_records section of supabase-schema.sql.</p>
        )}
      </CollapsiblePanel>

      {/* Registrations received (Entries) - moved to top */}
      <section className={`admin-panel ${styles.panel}`} id="entries">
        <div className="admin-panel-header">
          <div>
            <p className="admin-kicker">Registrations received</p>
            <h2>Entries</h2>
          </div>
          <Link className="admin-link-button" href="/admin/celebrations"><Cake size={18} />&nbsp; Celebrations</Link>
        </div>
        <div className={`admin-table-wrap ${styles.wrap}`}>
          <table className={`admin-table ${styles.table}`} aria-label="Volunteer registrations" role="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Celebrations</th>
                <th>Phone</th>
                <th>Address</th>
                <th>Event</th>
                <th>Custom Answers</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {!registrations?.entries.length ? (
                <tr>
                  <td colSpan={7}>{registrations ? "No registrations yet." : "Registrations unavailable. Check the Supabase connection."}</td>
                </tr>
              ) : (
                registrations.entries.map(record => (
                  <tr key={record.id}>
                    <td><strong>{record.name}</strong></td>
                    <td className={styles.action}>
                      <Link className="archive-link" href={{ pathname: "/admin/celebrations", query: { id: record.id } }}
                        aria-label={`Edit dates and photo for ${record.name}`}>
                        Edit dates &amp; photo
                      </Link>
                    </td>
                    <td data-label="Phone">{record.phone}</td>
                    <td data-label="Address">{record.address}</td>
                    <td data-label="Event">{record.eventId}</td>
                    <td>
                      <div style={{ fontSize: "12px", display: "flex", flexDirection: "column", gap: "4px" }}>
                        {Object.entries(record.answers || {}).map(([key, value]) => (
                          <span key={key}>
                            <strong>{key}:</strong> {value}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td data-label="Received">
                      {Number.isFinite(Date.parse(record.createdAt)) ? receivedDate.format(new Date(record.createdAt)) : record.createdAt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {registrations && pages > 1 && (
          <nav className={styles.pagination} aria-label="Registration pages">
            {page > 1 && <Link href={entriesHref(page - 1)} prefetch={false}><ChevronLeft size={16} /> Previous</Link>}
            <span>Page {page} of {pages}</span>
            {page < pages && <Link href={entriesHref(page + 1)} prefetch={false}>Next <ChevronRight size={16} /></Link>}
          </nav>
        )}
      </section>

      {/* Collapsible Panel for Current Site Event */}
      <CollapsiblePanel 
        kicker="Current site event" 
        title={currentEvent.titleEnglish || "Current Event"} 
        action={
          <a className="admin-link-button" href="/" target="_blank">
            View site
          </a>
        }
        defaultExpanded={true}
      >
        <EventForm key={currentEvent.id || "current"} event={currentEvent} />
      </CollapsiblePanel>

      {/* Collapsible Panel for Create Event */}
      <CollapsiblePanel 
        kicker="Push new event" 
        title="Create event"
        defaultExpanded={false}
      >
        <EventForm key="new" event={blankEvent} />
      </CollapsiblePanel>

      {/* Dynamic Questions Editor Panel */}
      <QuestionsEditor initialQuestions={questions} />

      {/* Gallery Manager Panel */}
      <GalleryManager initialImages={images} />
    </main>
  );
}

