import Link from "next/link";
import { Cake } from "lucide-react";
import { birthdaysThisMonth } from "@/lib/celebrations";
import type { listBirthdayRecords } from "@/lib/registration-store";
import styles from "./monthly-birthdays.module.css";

const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export function MonthlyBirthdays({ registrations, today }: {
  registrations: Awaited<ReturnType<typeof listBirthdayRecords>> | null; today: string;
}) {
  const birthdays = birthdaysThisMonth(registrations ?? [], today);
  return (
    <section className={styles.reminder} aria-labelledby="monthly-birthdays">
      <header className={styles.heading}>
        <Cake size={20} aria-hidden="true" />
        <h2 id="monthly-birthdays">{monthLabel.format(new Date(today))} birthdays</h2>
        {registrations && <span>{birthdays.length}</span>}
      </header>
      {!registrations ? <p>Birthday reminders are unavailable.</p> : birthdays.length === 0 ? (
        <p>No volunteer birthdays recorded for this month.</p>
      ) : (
        <ul className={styles.list}>
          {birthdays.map(({ volunteer, date }) => (
            <li key={volunteer.id}>
              <time dateTime={date}>{dayLabel.format(new Date(date))}</time>
              <Link href={{ pathname: "/admin/celebrations", query: { id: volunteer.id, occasion: "birthday" } }}>
                {volunteer.name}
              </Link>
              {date === today && <strong>Today</strong>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
