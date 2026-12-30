"use client";

import { useEffect, useMemo, useState } from "react";
import { Cake, Copy, Download, FileText, Heart, Image as ImageIcon, ImageOff, Share2 } from "lucide-react";
import { greetingCaption, type Celebration, type Occasion } from "@/lib/celebrations";
import { makePoster, posterPdf, type Poster, type PosterFields } from "./poster";
import "@fontsource/playfair-display/latin-700-italic.css";
import "@fontsource/montserrat/latin-700.css";
import "@fontsource/open-sans/latin-400.css";
import "@fontsource/open-sans/latin-700.css";
import "@fontsource/noto-sans-devanagari/devanagari-700.css";
import styles from "./studio.module.css";

function download(file: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function Preview({ details, name, initial, saved, saving, onCaption }: {
  details: Celebration; name: string; initial: Occasion; saved: boolean;
  saving: boolean; onCaption: (field: "birthdayCaption" | "anniversaryCaption", value: string) => void;
}) {
  const [occasion, setOccasion] = useState(initial);
  const [photoMode, setPhotoMode] = useState<Partial<Record<Occasion, boolean>>>({});
  const [render, setRender] = useState<{ poster: Poster; url: string; artwork: PosterFields; occasion: Occasion }>();
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState<string>();
  const caption = greetingCaption(details, name, occasion);
  const availablePhoto = occasion === "birthday" ? details.photo : details.couplePhoto;
  const photo = (photoMode[occasion] ?? true) ? availablePhoto : "";
  const { displayName, title, organization, website, coupleNames } = details;
  // Caption edits should not re-encode a 2160 x 2700 image on each keystroke.
  const artwork = useMemo(() => ({ photo, displayName, title, organization, website, coupleNames }),
    [photo, displayName, title, organization, website, coupleNames]);
  const current = render?.artwork === artwork && render.occasion === occasion;
  const permission = occasion === "birthday" ? details.permission : details.anniversaryPermission;
  const ready = current && saved && permission && !working;
  const recipient = occasion === "birthday" ? displayName || name : coupleNames || "the happy couple";
  const filename = "GreenPune-" + occasion + "-" + recipient.replace(/[^\p{L}\p{N}\p{M}]+/gu, "-").slice(0, 80);

  useEffect(() => {
    let cancelled = false;
    let url = "";
    setFailed(false);
    setMessage("");
    const timer = setTimeout(async () => {
      try {
        const poster = await makePoster(name, artwork, occasion);
        if (!cancelled) {
          url = URL.createObjectURL(poster.png);
          setRender({ url, poster, artwork, occasion });
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [artwork, name, occasion]);

  async function exportPoster(action: "png" | "pdf" | "share" | "copy") {
    if (!render || !ready) return;
    setWorking(true);
    setMessage("");
    try {
      if (action === "png") download(render.poster.png, filename + ".png");
      if (action === "pdf") download(await posterPdf(render.poster), filename + ".pdf");
      if (action === "share") {
        const file = new File([render.poster.png], filename + ".png", { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text: caption });
        } else {
          download(file, file.name);
          setMessage("File sharing is unavailable here. PNG downloaded for manual sharing.");
        }
      }
      if (action === "copy") {
        await navigator.clipboard.writeText(caption);
        setMessage("Caption copied.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setMessage("Could not complete that action. Try again.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className={styles.preview} aria-label="Poster preview">
      <div className={styles.toggle} role="group" aria-label="Occasion">
        <button aria-pressed={occasion === "birthday"} onClick={() => setOccasion("birthday")}><Cake /> Birthday</button>
        <button aria-pressed={occasion === "anniversary"} onClick={() => setOccasion("anniversary")}><Heart /> Anniversary</button>
      </div>
      <div className={styles.toggle} role="group" aria-label="Poster layout">
        <button aria-pressed={!!photo} disabled={!availablePhoto}
          onClick={() => setPhotoMode(previous => ({ ...previous, [occasion]: true }))}><ImageIcon /> With photo</button>
        <button aria-pressed={!photo}
          onClick={() => setPhotoMode(previous => ({ ...previous, [occasion]: false }))}><ImageOff /> No photo</button>
      </div>
      <div className={styles.paper} aria-busy={!current && !failed}>
        {failed ? <p role="alert">Preview unavailable. Check the photo or reload the page.</p> :
          current ? <img src={render.url} alt={`GreenPune ${occasion} greeting for ${recipient}`} /> : "Preparing preview..."}
      </div>
      <div className={styles.actions}>
        <button disabled={!ready} className={styles.primary} onClick={() => exportPoster("png")}><Download /> HD PNG</button>
        <button disabled={!ready} onClick={() => exportPoster("pdf")}><FileText /> PDF</button>
        <button disabled={!ready} onClick={() => exportPoster("share")}><Share2 /> Share</button>
      </div>
      {!permission ? <p>{occasion === "anniversary" ? "Both people must agree before sharing." : "Sharing permission is required to export."}</p> :
        !saved && <p>Save changes before exporting.</p>}
      <div className={styles.captionHead}>
        <label htmlFor="caption">Message caption</label>
        <button disabled={!ready} onClick={() => exportPoster("copy")}><Copy /> Copy</button>
      </div>
      <textarea id="caption" rows={4} value={draft ?? caption} disabled={saving} maxLength={1500}
        onBlur={() => setDraft(undefined)}
        onChange={event => {
          setDraft(event.target.value);
          onCaption(occasion === "birthday" ? "birthdayCaption" : "anniversaryCaption", event.target.value);
          setMessage("");
        }} />
      {message && <p role="status">{message}</p>}
    </section>
  );
}
