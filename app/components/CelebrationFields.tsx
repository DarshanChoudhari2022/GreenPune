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
  const [busy, setBusy] = useState<"photo" | "couplePhoto">();
  const [photoErrors, setPhotoErrors] = useState<Partial<Record<"photo" | "couplePhoto", string>>>({});
  const [today] = useState(() => indiaToday());
  const patch = (fields: Partial<Celebration>) => onChange(previous => ({ ...previous, ...fields }));
  const hint = mr ? "JPG, PNG किंवा WebP, कमाल १२ MB" : "JPG, PNG or WebP, up to 12 MB";

  async function choose(field: "photo" | "couplePhoto", file: File) {
    setBusy(field);
    onPreparing(true);
    setPhotoErrors(previous => ({ ...previous, [field]: "" }));
    try {
      patch({ [field]: await resizePortrait(file) });
    } catch {
      setPhotoErrors(previous => ({
        ...previous, [field]: mr ? "फोटो उघडता आला नाही. दुसरा फोटो निवडा." : "Could not open this photo. Choose another image."
      }));
    } finally {
      setBusy(undefined);
      onPreparing(false);
    }
  }

  return (
    <section className={styles.fields} aria-labelledby={id}>
      <h3 id={id}>{mr ? "वाढदिवस आणि लग्नाचा वाढदिवस" : "Birthday & anniversary"}
        <small>{mr ? "ऐच्छिक" : "Optional"}</small>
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
      {(["photo", "couplePhoto"] as const).map(field => {
        const couple = field === "couplePhoto";
        const label = couple ? (mr ? "जोडप्याचा फोटो" : "Anniversary couple photo") : (mr ? "वाढदिवसाचा फोटो" : "Birthday photo");
        const remove = couple ? (mr ? "जोडप्याचा फोटो काढा" : "Remove couple photo") : (mr ? "फोटो काढा" : "Remove photo");
        const error = photoErrors[field] || errors?.[field];
        return <div key={field}>
          <div className={styles.upload}>
            {value[field] ? <img src={value[field]} alt={mr ? label : couple ? "Selected couple photo" : "Selected portrait"} /> :
              <Camera size={22} aria-hidden="true" />}
            <div>
              <label className={styles.picker}>
                {busy === field ? (mr ? "प्रक्रिया सुरू आहे..." : "Preparing photo...") : label}
                <input name={field} type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled || !!busy}
                  onChange={e => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void choose(field, file);
                  }} />
              </label>
              <p>{hint}</p>
            </div>
            {value[field] && (
              <button type="button" title={remove} aria-label={remove} disabled={disabled || !!busy}
                onClick={() => { setPhotoErrors(previous => ({ ...previous, [field]: "" })); patch({ [field]: "" }); }}>
                <X size={18} />
              </button>
            )}
          </div>
          {error && <small role="alert">{error}</small>}
        </div>;
      })}
      {admin && <>
        <label className={styles.permission}>
          <input type="checkbox" name="permission" disabled={disabled} checked={value.permission}
            onChange={e => patch({ permission: e.target.checked })} />
          Volunteer has agreed to sharing birthday greetings.
        </label>
        <label className={styles.permission}>
          <input type="checkbox" name="anniversaryPermission" disabled={disabled} checked={value.anniversaryPermission}
            onChange={e => patch({ anniversaryPermission: e.target.checked })} />
          Both people have agreed to sharing anniversary greetings.
        </label>
      </>}
    </section>
  );
}
