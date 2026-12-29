import sharp from "sharp";
import { blankCelebration, celebrationErrors, type Celebration } from "./celebrations";

const maxBodyBytes = 2 * 1024 * 1024;

export async function readPayload(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader || Number(request.headers.get("content-length")) > maxBodyBytes) throw new Error("Invalid body");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBodyBytes) {
      await reader.cancel();
      throw new Error("Body too large");
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function parseCelebration(raw: unknown, admin = false, marathi = false, currentPhoto = "") {
  const data = { ...blankCelebration };
  const errors: Record<string, string> = {};
  if (raw === undefined && !admin) return { data, errors };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { data, errors: { ...errors, celebration: "Invalid celebration details." } };
  }
  const input = raw as Record<string, unknown>;
  if (admin && Object.keys(blankCelebration).some(field => input[field] == null)) {
    return { data, errors: { ...errors, celebration: "Incomplete details. Reload the volunteer and try again." } };
  }
  for (const field of ["birthDate", "anniversaryDate", "photo", "title", "organization", "displayName", "website",
    "birthdayCaption", "anniversaryCaption"] as const) {
    if (!admin && !["birthDate", "anniversaryDate", "photo"].includes(field)) continue;
    const value = input[field] ?? "";
    if (typeof value !== "string") errors[field] = "Invalid field.";
    else data[field] = value.trim();
  }
  if (input.permission !== undefined && typeof input.permission !== "boolean") {
    errors.permission = "Invalid permission.";
  }
  data.permission = input.permission === true;
  Object.assign(errors, celebrationErrors(data, marathi));
  if (data.photo && data.photo !== currentPhoto && !Object.keys(errors).length) {
    try {
      if (data.photo.length > 1600000 || !/^data:image\/(jpeg|webp|png);base64,[a-zA-Z0-9+/]+=*$/.test(data.photo)) {
        throw new Error("Invalid image");
      }
      const input = Buffer.from(data.photo.slice(data.photo.indexOf(",") + 1), "base64");
      const image = sharp(input, { limitInputPixels: 20000000, failOn: "warning" });
      const meta = await image.metadata();
      if (!["jpeg", "webp", "png"].includes(meta.format) || (meta.pages ?? 1) > 1) throw new Error("Unsupported image");
      const bytes = await image.rotate().resize(1080, 1080, { fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#fff" }).webp({ quality: 85 }).toBuffer();
      data.photo = "data:image/webp;base64," + bytes.toString("base64");
    } catch {
      errors.photo = marathi ? "वैध JPG, PNG किंवा WebP फोटो द्या." : "Choose a valid JPG, PNG or WebP portrait.";
    }
  }
  return { data, errors };
}

export function celebrationColumns(data: Celebration) {
  const { birthDate, anniversaryDate, ...profile } = data;
  return { birth_date: birthDate || null, anniversary_date: anniversaryDate || null, celebration: profile };
}
