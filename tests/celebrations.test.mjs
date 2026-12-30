import test from "node:test";
import assert from "node:assert/strict";
import {
  birthdaysThisMonth, blankCelebration, celebrationErrors, greetingCaption, indiaToday, nextDate, validDate, websiteUrl
} from "../lib/celebrations.ts";

test("legacy registrations need no celebration details or sharing permission", () => {
  assert.deepEqual(celebrationErrors(blankCelebration), {});
  assert.equal(blankCelebration.permission, false);
  assert.equal(nextDate("", "2027-01-01"), "");
});

test("dates are real calendar dates and anniversary follows birth", () => {
  const today = "2026-12-30";
  assert.equal(validDate(today, today), true);
  for (const date of ["2026-12-31", "2026-02-29", "2026-11-31", "2000-1-01", "1800-01-01"]) {
    assert.equal(validDate(date, today), false);
  }
  const data = { ...blankCelebration, anniversaryDate: "2005-03-12" };
  assert.deepEqual(celebrationErrors(data, false, today), {});
  assert.ok(celebrationErrors({ ...data, birthDate: "2005-03-12" }, false, today).anniversaryDate);
});

test("calendar uses Pune midnight, includes today and handles leap days", () => {
  assert.equal(indiaToday(new Date("2026-12-31T18:30:00Z")), "2027-01-01");
  assert.equal(nextDate("1998-01-05", "2027-01-05"), "2027-01-05");
  assert.equal(nextDate("1998-01-05", "2027-01-06"), "2028-01-05");
  assert.equal(nextDate("2000-02-29", "2027-02-28"), "2027-02-28");
  assert.equal(nextDate("2000-02-29", "2027-03-01"), "2028-02-29");
});

test("only HTTPS web links appear in posters and captions", () => {
  assert.equal(websiteUrl("bracketdex.com"), "https://bracketdex.com/");
  assert.equal(websiteUrl("https://example.org/team"), "https://example.org/team");
  for (const url of ["http://example.com", "javascript:alert(1)", "//example.com", "https://user@example.com", "not a site"]) {
    assert.equal(websiteUrl(url), "");
  }
  const data = { ...blankCelebration, displayName: "Volunteer", birthDate: "1990-06-01", website: "example.org" };
  const birthday = greetingCaption(data, "Private name", "birthday");
  assert.ok(birthday.startsWith("Volunteer "));
  assert.ok(birthday.includes("https://example.org/"));
  assert.ok(!birthday.includes("1990") && !birthday.includes("Private name"));
  assert.notEqual(birthday, greetingCaption(data, "Private name", "anniversary"));
});

test("custom captions stay specific to the volunteer's selected occasion", () => {
  const data = { ...blankCelebration, birthdayCaption: "Happy birthday!" };
  assert.equal(greetingCaption(data, "Name", "birthday"), "Happy birthday!");
  assert.notEqual(greetingCaption(data, "Name", "anniversary"), "Happy birthday!");
});

test("anniversary captions address both people without borrowing the birthday name", () => {
  const data = { ...blankCelebration, displayName: "Birthday Name", coupleNames: "Neha & Ajay" };
  assert.ok(greetingCaption(data, "Volunteer", "anniversary").startsWith("Neha & Ajay"));
  assert.ok(!greetingCaption({ ...data, coupleNames: "" }, "Volunteer", "anniversary").includes("Birthday Name"));
  assert.ok(!greetingCaption(data, "Volunteer", "birthday").includes("Neha & Ajay"));
});

test("monthly reminders include past and upcoming birthdays in date order, without duplicate entries", () => {
  const people = [
    { name: "Leap", phone: "1", birthDate: "2000-02-29" },
    { name: "Early", phone: "+91 90000", birthDate: "1996-02-01" },
    { name: "Early", phone: "+9190000", birthDate: "1996-02-01" },
    { name: "Same day", phone: "3", birthDate: "2000-02-15" },
    { name: "Next month", phone: "4", birthDate: "1996-03-01" },
    { name: "Unknown", phone: "5" },
  ];
  assert.deepEqual(birthdaysThisMonth(people, "2027-02-15").map(({ volunteer, date }) => [volunteer.name, date]), [
    ["Early", "2027-02-01"], ["Same day", "2027-02-15"], ["Leap", "2027-02-28"]
  ]);
});
