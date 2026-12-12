import JSZip from "jszip";
import {
  VISION_TYPES,
  getSwatchTextColor,
  simulateHex,
  type PaletteSwatchInput,
  type VisionTypeId,
} from "./cvdMath";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${["B", "KB", "MB", "GB"][i]}`;
}

export function validateRasterUpload(file: File): { valid: boolean; error?: string } {
  const lower = file.name.toLowerCase();
  const extOk = lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg");
  const mimeOk = ["image/png", "image/jpeg", "image/jpg"].includes(file.type.toLowerCase());

  if (!extOk && !mimeOk) {
    return {
      valid: false,
      error: `Unsupported file type "${file.name}". Please upload a PNG or JPG image.`,
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" is ${formatBytes(file.size)}, which exceeds the 10 MB limit.`,
    };
  }
  if (file.size === 0) {
    return { valid: false, error: `"${file.name}" appears to be empty.` };
  }
  return { valid: true };
}

export async function decodeImageFile(file: File): Promise<{
  width: number;
  height: number;
  imageElement: HTMLImageElement;
  objectUrl: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error(`"${file.name}" has zero image dimensions.`));
        return;
      }
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
        imageElement: img,
        objectUrl,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not decode "${file.name}". Please choose a valid PNG or JPG.`));
    };
    img.src = objectUrl;
  });
}

/**
 * Generates an original client-side sample brand graphic with distinct red, green,
 * blue, and yellow bar/badge geometry on a clean white card so red-green merging
 * and blue shifts are immediately obvious.
 */
export async function createSampleChartFile(): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 560;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  // White background card
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, 800, 560);

  // Subtle card header strip & title
  ctx.fillStyle = "#F4F2EC";
  ctx.fillRect(40, 36, 720, 76);

  ctx.fillStyle = "#0B0B0D";
  ctx.font = "700 26px Inter, system-ui, -apple-system, sans-serif";
  ctx.fillText("Brand Status & Performance Chart", 64, 82);

  // Four large high-contrast chart columns: Red, Green, Blue, Yellow
  const bars = [
    { label: "RED (Alert)", color: "#DC2626", x: 70, y: 180, w: 140, h: 250 },
    { label: "GREEN (Pass)", color: "#16A34A", x: 245, y: 150, w: 140, h: 280 },
    { label: "BLUE (Brand)", color: "#2563EB", x: 420, y: 210, w: 140, h: 220 },
    { label: "YELLOW (Warn)", color: "#EAB308", x: 595, y: 170, w: 140, h: 260 },
  ];

  for (const bar of bars) {
    ctx.fillStyle = bar.color;
    ctx.beginPath();
    ctx.roundRect(bar.x, bar.y, bar.w, bar.h, 18);
    ctx.fill();

    ctx.fillStyle = "#0B0B0D";
    ctx.font = "700 18px Inter, system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(bar.label, bar.x + bar.w / 2, 468);
  }

  // Side-by-side status pills in the footer area
  ctx.fillStyle = "#DC2626";
  ctx.beginPath();
  ctx.arc(140, 505, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#16A34A";
  ctx.beginPath();
  ctx.arc(315, 505, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#2563EB";
  ctx.beginPath();
  ctx.arc(490, 505, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#EAB308";
  ctx.beginPath();
  ctx.arc(665, 505, 16, 0, Math.PI * 2);
  ctx.fill();

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to generate sample graphic."));
        return;
      }
      resolve(new File([blob], "sample-brand-colors.png", { type: "image/png" }));
    }, "image/png");
  });
}

export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadSimulationZip(
  panels: Array<{ vision: VisionTypeId; blob: Blob }>,
  baseFileName: string
): Promise<string> {
  const cleanBase = baseFileName.replace(/\.[^/.]+$/, "");
  const zip = new JSZip();

  for (const p of panels) {
    zip.file(`${cleanBase}-${p.vision}.png`, p.blob);
  }

  const zipBlob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const zipFileName = `${cleanBase}-color-blindness-pack.zip`;
  triggerDownload(zipBlob, zipFileName);
  return zipFileName;
}

/**
 * Renders the 5-column palette simulation comparison grid as a clean high-resolution PNG
 * and triggers download.
 */
export async function exportPaletteGridPng(
  palette: PaletteSwatchInput[]
): Promise<{ fileName: string; blob: Blob }> {
  const colWidth = 300;
  const gap = 20;
  const paddingX = 40;
  const headerH = 110;
  const colHeaderH = 68;
  const swatchH = 74;
  const swatchGap = 12;
  const bottomPad = 48;

  const width = paddingX * 2 + VISION_TYPES.length * colWidth + (VISION_TYPES.length - 1) * gap;
  const height = headerH + colHeaderH + palette.length * (swatchH + swatchGap) + bottomPad;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable for palette grid export.");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#0B0B0D";
  ctx.font = "700 28px Inter, system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "top";
  ctx.fillText("Color Blindness Palette Comparison Grid", paddingX, 34);

  ctx.fillStyle = "#4F4E55";
  ctx.font = "500 16px Inter, system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `${palette.length} brand colours across Original, Protanopia, Deuteranopia, Tritanopia & Achromatopsia`,
    paddingX,
    72
  );

  VISION_TYPES.forEach((vInfo, colIdx) => {
    const x = paddingX + colIdx * (colWidth + gap);
    const yTop = headerH;

    // Column container
    ctx.fillStyle = "#F4F2EC";
    ctx.strokeStyle = "#E5E1D6";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(
      x,
      yTop,
      colWidth,
      colHeaderH + palette.length * (swatchH + swatchGap) + 12,
      16
    );
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0B0B0D";
    ctx.font = "700 16px Inter, system-ui, -apple-system, sans-serif";
    ctx.fillText(vInfo.label, x + 16, yTop + 16);

    palette.forEach((swatch, rowIdx) => {
      const simHex = simulateHex(swatch.hex, vInfo.id);
      const textColor = getSwatchTextColor(simHex);
      const sy = yTop + colHeaderH + rowIdx * (swatchH + swatchGap);

      ctx.fillStyle = simHex;
      ctx.beginPath();
      ctx.roundRect(x + 14, sy, colWidth - 28, swatchH, 12);
      ctx.fill();

      ctx.strokeStyle = "rgba(11,11,13,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.font = "700 15px Inter, system-ui, -apple-system, sans-serif";
      ctx.fillText(swatch.name || `Colour ${rowIdx + 1}`, x + 28, sy + 14);

      ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(simHex, x + 28, sy + 42);
    });
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((res) => {
      if (!res) {
        reject(new Error("Failed to render palette grid PNG."));
        return;
      }
      resolve(res);
    }, "image/png");
  });

  const fileName = "palette-color-blindness-grid.png";
  triggerDownload(blob, fileName);
  return { fileName, blob };
}
