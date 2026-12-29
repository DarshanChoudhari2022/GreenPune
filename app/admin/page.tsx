import { redirect } from "next/navigation";
import Link from "next/link";
import { Cake } from "lucide-react";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getCurrentEvent, listEvents } from "@/lib/event-store";
import { listRegistrations } from "@/lib/registration-store";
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

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false }
};

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata"
    }).format(new Date(value));
  } catch {
    return value;
  }
}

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

export default async function AdminPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  const [registrationsWithDates, events, currentEvent, questions, images, funds] = await Promise.all([
    listRegistrations(true).catch(() => null),
    listEvents(),
    getCurrentEvent(),
    listQuestions(),
    listGalleryImages(),
    listFunds(true)
  ]);
  const registrations = registrationsWithDates ?? await listRegistrations().catch(() => null);

  const bringTreeCount = registrations?.filter((record) => record.canBringTree === "yes" || record.answers?.canBringTree === "yes").length;

  // Sort registrations latest first
  const sortedRegistrations = [...(registrations ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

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

      <MonthlyBirthdays registrations={registrationsWithDates} today={indiaToday()} />

      <section className="admin-stats">
        <article>
          <span>Total registrations</span>
          <strong>{registrations?.length ?? "Unavailable"}</strong>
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
      <section className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <p className="admin-kicker">Registrations received</p>
            <h2>Entries</h2>
          </div>
          <Link className="admin-link-button" href="/admin/celebrations"><Cake size={18} />&nbsp; Celebrations</Link>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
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
              {sortedRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={7}>{registrations ? "No registrations yet." : "Registrations unavailable. Check the Supabase connection."}</td>
                </tr>
              ) : (
                sortedRegistrations.map((record, index) => (
                  <tr key={record.id || `${record.phone}-${index}`}>
                    <td>{record.name}</td>
                    <td>
                      <Link className="archive-link" href={{ pathname: "/admin/celebrations", query: { id: record.id } }}
                        aria-label={`Edit dates and photo for ${record.name}`}>
                        Edit dates &amp; photo
                      </Link>
                    </td>
                    <td><code>{record.phone}</code></td>
                    <td>{record.address}</td>
                    <td><code>{record.eventId}</code></td>
                    <td>
                      <div style={{ fontSize: "12px", display: "flex", flexDirection: "column", gap: "4px" }}>
                        {Object.entries(record.answers || {}).map(([key, value]) => (
                          <span key={key}>
                            <strong>{key}:</strong> {value}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>{formatDate(record.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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

