import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { listRegistrations } from "@/lib/registration-store";
import { indiaToday } from "@/lib/celebrations";
import { Studio } from "./studio";
import styles from "./studio.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Volunteer celebrations", robots: { index: false, follow: false } };

export default async function CelebrationsPage({ searchParams }: {
  searchParams: Promise<{ id?: string; occasion?: string }>;
}) {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const { id, occasion } = await searchParams;
  const registrations = await listRegistrations(true).catch(() => null);
  const volunteers = registrations?.map(({ id, name, phone, eventId, birthDate, anniversaryDate }) => ({
    id, name, phone, eventId, birthDate: birthDate || "", anniversaryDate: anniversaryDate || ""
  }));
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/admin"><ArrowLeft size={16} /> GreenPune Admin</Link>
        <h1>Volunteer celebrations</h1>
      </header>
      {!volunteers ? <p role="alert">Could not load volunteers. Check the Supabase connection and apply the Volunteer celebrations section of supabase-schema.sql.</p> :
        volunteers.length ? <Studio volunteers={volunteers} requestedId={id}
          requestedOccasion={occasion === "birthday" ? "birthday" : undefined} today={indiaToday()} /> :
          <div className={styles.empty}>
            <h2>No volunteer registrations yet</h2>
            <Link href="/register">Register a volunteer</Link>
          </div>}
    </main>
  );
}
