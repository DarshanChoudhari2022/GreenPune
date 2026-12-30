import sharp from "sharp";
import { blankCelebration, celebrationErrors, type Celebration } from "./celebrations";

const maxBodyBytes = 3.5 * 1024 * 1024;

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

export async function parseCelebration(raw: unknown, admin = false, marathi = false, current = blankCelebration) {
  const data = { ...blankCelebration };
  const errors: Record<string, string> = {};
  if (raw === undefined && !admin) return { data, errors };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { data, errors: { ...errors, celebration: "Invalid celebration details." } };
  }
  const input = raw as Record<string, unknown>;
  if (admin && Object.keys(blankCelebration).some(field =>
    !["couplePhoto", "coupleNames", "anniversaryPermission"].includes(field) && input[field] == null)) {
    return { data, errors: { ...errors, celebration: "Incomplete details. Reload the volunteer and try again." } };
  }
  for (const field of ["birthDate", "anniversaryDate", "photo", "couplePhoto", "coupleNames", "title", "organization", "displayName", "website",
    "birthdayCaption", "anniversaryCaption"] as const) {
    if (!admin && !["birthDate", "anniversaryDate", "photo", "couplePhoto"].includes(field)) continue;
    const value = input[field] ?? current[field];
    if (typeof value !== "string") errors[field] = "Invalid field.";
    else data[field] = value.trim();
  }
  if (admin) {
    if (typeof input.permission !== "boolean") errors.permission = "Invalid permission.";
    data.permission = input.permission === true;
    if (input.anniversaryPermission !== undefined && typeof input.anniversaryPermission !== "boolean") {
      errors.anniversaryPermission = "Invalid anniversary permission.";
    }
    data.anniversaryPermission = (input.anniversaryPermission ?? current.anniversaryPermission) === true;
  }
  Object.assign(errors, celebrationErrors(data, marathi));
  for (const field of ["photo", "couplePhoto"] as const) {
    if (!data[field] || data[field] === current[field] || Object.keys(errors).length) continue;
    try {
      if (data[field].length > 1600000 || !/^data:image\/(jpeg|webp|png);base64,[a-zA-Z0-9+/]+=*$/.test(data[field])) {
        throw new Error("Invalid image");
      }
      const input = Buffer.from(data[field].slice(data[field].indexOf(",") + 1), "base64");
      const image = sharp(input, { limitInputPixels: 20000000, failOn: "warning" });
      const meta = await image.metadata();
      if (!["jpeg", "webp", "png"].includes(meta.format) || (meta.pages ?? 1) > 1) throw new Error("Unsupported image");
      const bytes = await image.rotate().resize(1080, 1080, { fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#fff" }).webp({ quality: 85 }).toBuffer();
      data[field] = "data:image/webp;base64," + bytes.toString("base64");
    } catch {
      errors[field] = marathi ? "वैध JPG, PNG किंवा WebP फोटो द्या." : "Choose a valid JPG, PNG or WebP photo.";
    }
  }
  return { data, errors };
}

export function celebrationColumns(data: Celebration) {
  const { birthDate, anniversaryDate, ...profile } = data;
  return { birth_date: birthDate || null, anniversary_date: anniversaryDate || null, celebration: profile };
}
