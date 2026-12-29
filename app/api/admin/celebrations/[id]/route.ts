import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { parseCelebration, readPayload } from "@/lib/celebration-input";
import { getCelebration, updateCelebration } from "@/lib/registration-store";

type Context = { params: Promise<{ id: string }> };

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(_request: Request, { params }: Context) {
  if (!(await isAdminAuthenticated())) return reply({ message: "Sign in again." }, 401);
  try {
    const details = await getCelebration((await params).id);
    return details ? reply({ details }) : reply({ message: "Registration not found." }, 404);
  } catch {
    return reply({ message: "Could not load this registration." }, 503);
  }
}

export async function POST(request: Request, { params }: Context) {
  if (!(await isAdminAuthenticated())) return reply({ message: "Sign in again." }, 401);
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return reply({ message: "Expected JSON." }, 415);
  }
  const raw = await readPayload(request).catch(() => null);
  if (!raw) return reply({ message: "Check the form and image size." }, 400);
  try {
    const { id } = await params;
    const current = await getCelebration(id);
    if (!current) return reply({ message: "Registration not found." }, 404);
    const { data, errors } = await parseCelebration(raw, true, false, current.photo);
    if (Object.keys(errors).length) return reply({ message: Object.values(errors)[0], errors }, 400);
    await updateCelebration(id, data);
    return reply({ details: data });
  } catch {
    return reply({ message: "Changes could not be saved. Check the connection and try again." }, 503);
  }
}
