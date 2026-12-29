import { NextResponse } from "next/server";
import { validateRegistration, type RegistrationInput } from "@/lib/registration";
import { hasRegistration, registrationCount, saveRegistration } from "@/lib/registration-store";
import { parseCelebration, readPayload } from "@/lib/celebration-input";

// In-memory rate limiting: max 5 requests per 60 seconds per IP
const rateLimitMap = new Map<string, { count: number; expiresAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.expiresAt) {
    rateLimitMap.set(ip, { count: 1, expiresAt: now + 60000 });
    return false;
  }

  if (entry.count >= 5) {
    return true;
  }

  entry.count += 1;
  return false;
}

export async function POST(request: Request) {
  // Client IP for rate limiting
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        ok: false,
        message: "Too many requests. Please wait a minute before trying again."
      },
      { status: 429 }
    );
  }

  let payload: Partial<RegistrationInput> & { website?: string };

  try {
    payload = (await readPayload(request)) as Partial<RegistrationInput> & { website?: string };
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid request body." },
      { status: 400 }
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      [payload.eventId, payload.name, payload.phone, payload.phoneCountryCode, payload.address, payload.website]
        .some((value) => value !== undefined && typeof value !== "string") ||
      (payload.lang !== undefined && payload.lang !== "en" && payload.lang !== "mr") ||
      (payload.answers !== undefined && (!payload.answers || typeof payload.answers !== "object" ||
        Array.isArray(payload.answers) || Object.values(payload.answers).some((value) => typeof value !== "string")))) {
    return NextResponse.json({ ok: false, message: "Invalid registration data." }, { status: 400 });
  }

  // Discard submissions that fill the hidden honeypot field.
  if (payload.website && payload.website.trim().length > 0) {
    return NextResponse.json({ ok: true, message: "Registration received." });
  }

  const validation = await validateRegistration(payload, payload.lang || "mr");

  if (!validation.ok) {
    return NextResponse.json(
      { ok: false, errors: validation.errors },
      { status: 400 }
    );
  }

  // Combine country code and 10-digit phone number
  const cleanPhone = (payload.phone || "").replace(/\s+/g, "");
  const formattedPhone = `+91${cleanPhone}`;
  const trimmedName = (payload.name || "").trim();
  const eventId = payload.eventId || "";

  const { data: details, errors } = await parseCelebration(payload.celebration, false, payload.lang === "mr");
  if (Object.keys(errors).length) {
    return NextResponse.json({ ok: false, errors }, { status: 400 });
  }
  const record = {
    eventId, name: trimmedName, phone: formattedPhone,
    address: (payload.address || "").trim(),
    canBringTree: payload.answers?.canBringTree === "yes" ? "yes" as const : "no" as const,
    answers: payload.answers || {}, createdAt: new Date().toISOString()
  };
  try {
    if (await hasRegistration(eventId, formattedPhone)) {
      return NextResponse.json({
        ok: false,
        message: payload.lang === "mr"
          ? "या मोबाईल क्रमांकाने आधीच नोंदणी झाली आहे. बदलांसाठी आयोजकांशी संपर्क साधा."
          : "Already registered for this event. Contact the organizers to update your details."
      }, { status: 400 });
    }
    await saveRegistration(record, details);
  } catch {
    return NextResponse.json({
      ok: false,
      message: payload.lang === "mr" ? "नोंदणी जतन करता आली नाही. कृपया पुन्हा प्रयत्न करा."
        : "Registration could not be saved. Please try again."
    }, { status: 500 });
  }

  // Optional Web3Forms delivery for notifications if configured
  const web3FormsKey = process.env.WEB3FORMS_ACCESS_KEY || process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY;
  if (web3FormsKey) {
    try {
      const notification = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        signal: AbortSignal.timeout(5000),
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          access_key: web3FormsKey,
          subject: `New GreenPune Volunteer Registration: ${trimmedName}`,
          from_name: "GreenPune Registrations",
          name: trimmedName,
          phone: formattedPhone,
          address: record.address,
          can_bring_tree: record.canBringTree,
          event_id: record.eventId,
          submitted_at: record.createdAt
        })
      });
      const result = await notification.json();
      if (!notification.ok || result?.success !== true) {
        console.error("Web3Forms notification rejected:", notification.status);
      }
    } catch (err: any) {
      console.error("Web3Forms notification error (non-blocking):", err.message || err);
    }
  }

  return NextResponse.json({ ok: true });
}

export async function GET() {
  try {
    return NextResponse.json({ ok: true, count: await registrationCount() });
  } catch (err: any) {
    console.error("GET count error:", err);
    return NextResponse.json({ ok: false, count: 0 }, { status: 500 });
  }
}
