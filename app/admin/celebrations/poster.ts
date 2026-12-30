import { websiteUrl, type Celebration, type Occasion } from "@/lib/celebrations";

type LinkArea = { url: string; x: number; y: number; width: number; height: number };
export type Poster = { png: Blob; links: LinkArea[] };

async function loadImage(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

const bodyFont = '"Open Sans", "Noto Sans Devanagari", sans-serif';
const nameFont = '"Montserrat", "Noto Sans Devanagari", sans-serif';
const displayFont = '"Playfair Display", Georgia, serif';

export type PosterFields = Pick<Celebration, "photo" | "displayName" | "title" | "organization" | "website" | "coupleNames">;

export async function makePoster(name: string, data: PosterFields, occasion: Occasion): Promise<Poster> {
  const [logo, skyline, flag, photo] = await Promise.all([
    loadImage("/images/greenpune-logo.png"), loadImage("/images/pune-footer-panorama.webp"),
    loadImage("/images/celebration-flag.svg"),
    data.photo ? loadImage(data.photo) : null,
    document.fonts.load('italic 700 134px "Playfair Display"'),
    document.fonts.load('700 64px "Montserrat"'),
    document.fonts.load('700 43px "Noto Sans Devanagari"', "युवा"),
    document.fonts.load('400 38px "Open Sans"'), document.fonts.load('700 42px "Open Sans"')
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 2160;
  canvas.height = 2700;
  const ctx = canvas.getContext("2d")!;
  const links: LinkArea[] = [];
  // Keep the template coordinates in 1080 x 1350 units, drawing directly at 2x.
  ctx.scale(2, 2);
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.drawImage(logo, 360, 16, 360, 123);
  ctx.drawImage(skyline, 0, 1115, 1080, 139);
  // Align to the existing Shaniwar Wada flagpole without changing the site footer.
  ctx.drawImage(flag, 798.5, 1126, 25, 17);
  ctx.textAlign = "center";

  function line(text: string, y: number, size: number, color: string, family = bodyFont,
    weight = "700", url = "", underline = false) {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px " + family;
    const measured = ctx.measureText(text).width;
    if (measured > 970) {
      size *= 970 / measured;
      ctx.font = weight + " " + size + "px " + family;
    }
    const m = ctx.measureText(text);
    const baseline = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    ctx.fillText(text, 540, baseline, 970);
    const width = Math.min(970, m.width);
    if (underline) ctx.fillRect(540 - width / 2, baseline + 4, width, 2);
    if (url) links.push({ url, x: 540 - width / 2, y: y - size * .65, width, height: size * 1.3 });
  }

  line("H A P P Y", 175, 41, "#996719");
  for (const x of [392, 688]) {
    ctx.save();
    ctx.translate(x, 175);
    ctx.beginPath();
    ctx.moveTo(0, -16);
    for (let i = 0; i < 4; i++) {
      ctx.quadraticCurveTo(3, -3, 16, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill();
    ctx.restore();
  }
  line(occasion === "birthday" ? "Birthday" : "Anniversary", 274, 134, "#0b5031", displayFont, "italic 700");
  const anniversary = occasion === "anniversary";
  if (photo && anniversary) {
    // Fit the whole image so a wide couple photo does not lose either person.
    const scale = Math.min(820 / photo.width, 456 / photo.height);
    const width = photo.width * scale;
    const height = photo.height * scale;
    const x = 540 - width / 2;
    const y = 575 - height / 2;
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 7, width + 14, height + 14, 32);
    ctx.fillStyle = "#7db46c";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 25);
    ctx.clip();
    ctx.drawImage(photo, x, y, width, height);
    ctx.restore();
  } else if (photo) {
    ctx.beginPath();
    ctx.arc(540, 576, 221, 0, Math.PI * 2);
    ctx.fillStyle = "#7db46c";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(540, 576, 212, 0, Math.PI * 2);
    ctx.clip();
    const side = Math.min(photo.width, photo.height);
    ctx.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 328, 364, 424, 424);
    ctx.restore();
  } else {
    ctx.strokeStyle = "#b7cfae";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(248, 504);
    ctx.lineTo(446, 504);
    ctx.moveTo(634, 504);
    ctx.lineTo(832, 504);
    ctx.stroke();
    if (anniversary) {
      ctx.strokeStyle = "#a77927";
      ctx.lineWidth = 5;
      for (const [x, y] of [[523, 499], [557, 511]]) {
        ctx.beginPath();
        ctx.arc(x, y, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#548657";
      for (const angle of [-.9, .9]) {
        ctx.beginPath();
        ctx.ellipse(540 + angle * 21, 496, 12, 25, angle, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (anniversary) {
    const nameY = photo ? 886 : 644;
    line(data.coupleNames || "To the happy couple", nameY, 62, "#123e30", nameFont);
    line("Wishing you both a lifetime of love,", nameY + 94, 40, "#3e674b", bodyFont, "400");
    line("laughter, and growing together.", nameY + 147, 40, "#3e674b", bodyFont, "400");
  } else {
    const website = websiteUrl(data.website);
    const extraRows = Number(!!data.organization) + Number(!!website);
    const nameY = photo ? 915 + (2 - extraRows) * 29 - (data.title ? 0 : 24) : 660;
    if (data.title) line(data.title, nameY - 68, 43, "#407521");
    line(data.displayName.trim() || name, nameY, 64, "#123e30", nameFont);
    if (data.organization) line(data.organization, nameY + 71, 38, "#3e674b", bodyFont, "400");
    if (website) {
      line(website.replace(/^https:\/\//, "").replace(/\/$/, ""), nameY + (data.organization ? 132 : 74),
        39, "#19623c", bodyFont, "700", website, true);
    }
    if (!photo) line("Wishing you joy and a wonderful year ahead.", 925, 40, "#3e674b", bodyFont, "400");
  }
  line("greenpune.in", 1292, 42, "#174934", bodyFont, "700", "https://greenpune.in/");
  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Poster render failed")), "image/png");
  });
  return { png, links };
}

export async function posterPdf({ png, links }: Poster) {
  const { PDFDocument, PDFString } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([1080, 1350]);
  const image = await pdf.embedPng(await png.arrayBuffer());
  page.drawImage(image, { x: 0, y: 0, width: 1080, height: 1350 });
  for (const { url, x, y, width, height } of links) {
    const annotation = pdf.context.obj({
      Type: "Annot", Subtype: "Link", Border: [0, 0, 0],
      Rect: [x, 1350 - y - height, x + width, 1350 - y],
      A: { Type: "Action", S: "URI", URI: PDFString.of(url) }
    });
    page.node.addAnnot(pdf.context.register(annotation));
  }
  return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
}
