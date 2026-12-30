export type Occasion = "birthday" | "anniversary";

export type Celebration = {
  birthDate: string;
  anniversaryDate: string;
  photo: string;
  couplePhoto: string;
  coupleNames: string;
  permission: boolean;
  anniversaryPermission: boolean;
  displayName: string;
  title: string;
  organization: string;
  website: string;
  birthdayCaption: string;
  anniversaryCaption: string;
};

export const blankCelebration: Celebration = {
  birthDate: "", anniversaryDate: "", photo: "", couplePhoto: "", coupleNames: "", permission: false,
  anniversaryPermission: false,
  displayName: "", title: "", organization: "", website: "",
  birthdayCaption: "", anniversaryCaption: ""
};

export function indiaToday(now = new Date()) {
  return now.toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
}

export function validDate(value: string, today = indiaToday()) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= "1900-01-01" && value <= today &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

export function nextDate(date: string, today: string) {
  if (!date) return "";
  const monthDay = date.slice(5);
  const inYear = (year: number) => {
    const candidate = year + "-" + monthDay;
    // Observe leap-day celebrations on 28 February in non-leap years.
    return monthDay === "02-29" && new Date(candidate).getUTCMonth() !== 1
      ? year + "-02-28" : candidate;
  };
  const year = Number(today.slice(0, 4));
  return inYear(year) < today ? inYear(year + 1) : inYear(year);
}

export function birthdaysThisMonth<T extends { birthDate?: string; name: string; phone: string }>(
  volunteers: readonly T[], today = indiaToday()
) {
  const month = today.slice(0, 7);
  const seen = new Set<string>();
  return volunteers.flatMap(volunteer => {
    if (!volunteer.birthDate || !validDate(volunteer.birthDate, today)) return [];
    const date = nextDate(volunteer.birthDate, month + "-01");
    if (!date.startsWith(month + "-")) return [];
    const key = JSON.stringify([volunteer.phone.replace(/\D/g, ""), volunteer.name.trim().toLowerCase(), date]);
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ volunteer, date }];
  }).sort((a, b) => a.date.localeCompare(b.date) || a.volunteer.name.localeCompare(b.volunteer.name));
}

export function websiteUrl(input: string) {
  if (!input.trim() || input.startsWith("/")) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(input) ? input : "https://" + input);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".") ||
        /\s/.test(input) || input.includes("\\") || /^(?!https:\/\/)[a-z]+:/i.test(input)) return "";
    return url.href;
  } catch {
    return "";
  }
}

export function celebrationErrors(data: Celebration, marathi = false, today = indiaToday()) {
  const errors: Record<string, string> = {};
  for (const field of ["birthDate", "anniversaryDate"] as const) {
    if (data[field] && !validDate(data[field], today)) {
      errors[field] = marathi ? "आजपर्यंतची वैध तारीख टाका." : "Enter a valid date no later than today.";
    }
  }
  if (data.birthDate && data.anniversaryDate && data.birthDate >= data.anniversaryDate) {
    errors.anniversaryDate = marathi ? "वर्धापनदिन जन्मतारखेनंतरचा असावा." : "Anniversary must be after the date of birth.";
  }
  if (data.website && (!websiteUrl(data.website) || data.website.length > 150)) {
    errors.website = "Enter a valid HTTPS website.";
  }
  for (const field of ["displayName", "organization", "title"] as const) {
    if (data[field].length > 80) errors[field] = "Use at most 80 characters.";
  }
  if (data.coupleNames.length > 120) errors.coupleNames = "Use at most 120 characters for both names.";
  for (const field of ["birthdayCaption", "anniversaryCaption"] as const) {
    if (data[field].length > 1500) errors[field] = "Use at most 1500 characters for a caption.";
  }
  return errors;
}

export function greetingCaption(data: Celebration, name: string, occasion: Occasion) {
  const custom = occasion === "birthday" ? data.birthdayCaption : data.anniversaryCaption;
  if (custom) return custom;
  if (occasion === "anniversary") return [
    data.coupleNames ? data.coupleNames + " यांना लग्नाच्या वाढदिवसाच्या हार्दिक शुभेच्छा!" :
      "तुम्हा दोघांना लग्नाच्या वाढदिवसाच्या हार्दिक शुभेच्छा!",
    "तुमच्या सहजीवनात प्रेम, आनंद आणि आपुलकी सदैव बहरत राहो!",
    "ग्रीनपुणे परिवार | https://greenpune.in"
  ].join("\n\n");
  const person = data.displayName || name;
  return [person + " यांना वाढदिवसाच्या हार्दिक शुभेच्छा!",
    "पुणे अधिक हिरवेगार करण्यासाठी तुम्ही दिलेल्या योगदानाबद्दल मनःपूर्वक आभार!",
    "ग्रीनपुणे परिवार | https://greenpune.in", websiteUrl(data.website)].filter(Boolean).join("\n\n");
}
