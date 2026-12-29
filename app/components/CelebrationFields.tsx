"use client";

import { useId, useState, type Dispatch, type SetStateAction } from "react";
import { Camera, X } from "lucide-react";
import { indiaToday, type Celebration } from "@/lib/celebrations";
import styles from "./celebration-fields.module.css";

async function resizePortrait(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error("Unsupported photo");
  }
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, 1080 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const jpeg = canvas.toDataURL("image/jpeg", 0.9);
    return jpeg.length > 1500000 ? canvas.toDataURL("image/jpeg", 0.72) : jpeg;
  } finally {
    image.close();
  }
}

type Props = {
  value: Celebration;
  onChange: Dispatch<SetStateAction<Celebration>>;
  onPreparing: (busy: boolean) => void;
  lang?: "en" | "mr";
  admin?: boolean;
  disabled?: boolean;
  errors?: Record<string, string>;
};

export function CelebrationFields({ value, onChange, lang, admin, errors, disabled, onPreparing }: Props) {
  const id = useId();
  const mr = lang === "mr";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [today] = useState(() => indiaToday());
  const patch = (fields: Partial<Celebration>) => onChange(previous => ({ ...previous, ...fields }));
  const photoLabel = value.photo ? (mr ? "फोटो बदला" : "Change photo") : (mr ? "फोटो जोडा" : "Add photo");
  const hint = mr ? "JPG, PNG किंवा WebP, कमाल १२ MB" : "JPG, PNG or WebP, up to 12 MB";

  async function choose(file: File) {
    setBusy(true);
    onPreparing(true);
    setError("");
    try {
      patch({ photo: await resizePortrait(file) });
    } catch {
      setError(mr ? "फोटो उघडता आला नाही. दुसरा फोटो निवडा." : "Could not open this photo. Choose another image.");
    } finally {
      setBusy(false);
      onPreparing(false);
    }
  }

  return (
    <section className={styles.fields} aria-labelledby={id}>
      <h3 id={id}>{mr ? "वाढदिवस आणि लग्नाचा वाढदिवस" : "Birthday & anniversary"}
        {!admin && <small>{mr ? "ऐच्छिक" : "Optional"}</small>}
      </h3>
      <div className={styles.dates}>
        {(["birthDate", "anniversaryDate"] as const).map(field => (
          <label key={field}>
            {field === "birthDate" ? (mr ? "जन्मतारीख" : "Date of birth") : (mr ? "लग्नाची तारीख" : "Wedding anniversary")}
            <input name={field} type="date" min="1900-01-01" max={today} value={value[field]} disabled={disabled}
              onChange={event => patch({ [field]: event.target.value })} />
            {errors?.[field] && <small role="alert">{errors[field]}</small>}
          </label>
        ))}
      </div>
      <div className={styles.upload}>
        {value.photo ? <img src={value.photo} alt={mr ? "निवडलेला फोटो" : "Selected portrait"} /> : <Camera size={22} aria-hidden="true" />}
        <div>
          <label className={styles.picker}>
            {busy ? (mr ? "प्रक्रिया सुरू आहे..." : "Preparing photo...") : photoLabel}
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled || busy}
              onChange={e => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void choose(file);
              }} />
          </label>
          <p>{hint}</p>
        </div>
        {value.photo && (
          <button type="button" title={mr ? "फोटो काढा" : "Remove photo"} aria-label={mr ? "फोटो काढा" : "Remove photo"}
            disabled={disabled || busy} onClick={() => { setError(""); patch({ photo: "" }); }}><X size={18} /></button>
        )}
      </div>
      {(error || errors?.photo) && <small role="alert">{error || errors?.photo}</small>}
      <label className={styles.permission}>
        <input type="checkbox" name="permission" disabled={disabled} checked={value.permission}
          onChange={e => patch({ permission: e.target.checked })} />
        {admin ? "Volunteer has agreed to sharing personalized greeting posters."
          : mr ? "ग्रीनपुणे माझे नाव व फोटो वापरून शुभेच्छापत्र शेअर करू शकते."
          : "GreenPune may share birthday or anniversary greetings with my name and photo."}
      </label>
    </section>
  );
}
