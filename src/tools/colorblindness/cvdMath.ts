export type VisionTypeId =
  | "original"
  | "protanopia"
  | "deuteranopia"
  | "tritanopia"
  | "achromatopsia";

export interface VisionTypeInfo {
  id: VisionTypeId;
  label: string;
  shortTitle: string;
  description: string;
  altSummary: string;
}

export const VISION_TYPES: VisionTypeInfo[] = [
  {
    id: "original",
    label: "Original",
    shortTitle: "Original",
    description: "Full trichromatic vision with all three cone channels.",
    altSummary: "original full-colour reference view",
  },
  {
    id: "protanopia",
    label: "Protanopia (no red)",
    shortTitle: "Protanopia",
    description: "Reds darken and reds and greens shift toward olive yellows.",
    altSummary: "protanopia red-blind simulation where reds darken and merge with greens",
  },
  {
    id: "deuteranopia",
    label: "Deuteranopia (no green)",
    shortTitle: "Deuteranopia",
    description: "Reds and greens merge while blues remain distinct.",
    altSummary: "deuteranopia green-blind simulation where reds and greens merge",
  },
  {
    id: "tritanopia",
    label: "Tritanopia (no blue)",
    shortTitle: "Tritanopia",
    description: "Blues and greens shift toward cyan; yellows fade toward pale pink.",
    altSummary: "tritanopia blue-blind simulation where blues shift toward cyan",
  },
  {
    id: "achromatopsia",
    label: "Achromatopsia (no colour)",
    shortTitle: "Achromatopsia",
    description: "Complete absence of hue; only brightness differences remain.",
    altSummary: "achromatopsia greyscale simulation showing luminance contrast only",
  },
];

/**
 * Machado, Oliveira & Fernandes (2009) physiologically based CVD simulation matrices (severity = 1.0)
 * defined over linear sRGB [0..1] components.
 */
const MACHADO_MATRICES: Record<
  Exclude<VisionTypeId, "original" | "achromatopsia">,
  readonly [number, number, number, number, number, number, number, number, number]
> = {
  protanopia: [
    0.152286, 1.052583, -0.204868,
    0.114503, 0.786281,  0.099216,
   -0.003882, -0.048116, 1.051998,
  ],
  deuteranopia: [
    0.367322, 0.860646, -0.227968,
    0.280085, 0.672501,  0.047413,
   -0.011820, 0.042940,  0.968881,
  ],
  tritanopia: [
    1.255528, -0.076749, -0.178779,
   -0.078411,  0.930809,  0.147602,
    0.004733,  0.691367,  0.303900,
  ],
};

// Precompute 8-bit sRGB -> linear LUT and high-res linear -> sRGB helper
const SRGB_TO_LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const v = i / 255;
  SRGB_TO_LINEAR[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function linearToSrgbByte(c: number): number {
  const v = clamp01(c);
  const s = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, Math.round(s * 255)));
}

export function normalizeHex(input: string): string | null {
  const clean = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean}`.toUpperCase();
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toH = (n: number) =>
    Math.min(255, Math.max(0, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toH(r)}${toH(g)}${toH(b)}`.toUpperCase();
}

export function simulateRgb(
  r: number,
  g: number,
  b: number,
  vision: VisionTypeId
): { r: number; g: number; b: number } {
  if (vision === "original") {
    return { r, g, b };
  }

  const lr = SRGB_TO_LINEAR[Math.min(255, Math.max(0, Math.round(r)))];
  const lg = SRGB_TO_LINEAR[Math.min(255, Math.max(0, Math.round(g)))];
  const lb = SRGB_TO_LINEAR[Math.min(255, Math.max(0, Math.round(b)))];

  if (vision === "achromatopsia") {
    const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    const byte = linearToSrgbByte(lum);
    return { r: byte, g: byte, b: byte };
  }

  const m = MACHADO_MATRICES[vision];
  const outR = m[0] * lr + m[1] * lg + m[2] * lb;
  const outG = m[3] * lr + m[4] * lg + m[5] * lb;
  const outB = m[6] * lr + m[7] * lg + m[8] * lb;

  return {
    r: linearToSrgbByte(outR),
    g: linearToSrgbByte(outG),
    b: linearToSrgbByte(outB),
  };
}

export function simulateHex(hex: string, vision: VisionTypeId): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#0B0B0D";
  const sim = simulateRgb(rgb.r, rgb.g, rgb.b, vision);
  return rgbToHex(sim.r, sim.g, sim.b);
}

/**
 * Perceptual OKLab coordinates for accurate colour-confusion pair distance checks.
 */
function rgbToOklab(r: number, g: number, b: number): [number, number, number] {
  const lr = SRGB_TO_LINEAR[r];
  const lg = SRGB_TO_LINEAR[g];
  const lb = SRGB_TO_LINEAR[b];

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

function oklabDistance(hex1: string, hex2: string): number {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  if (!c1 || !c2) return 100;
  const [L1, a1, b1] = rgbToOklab(c1.r, c1.g, c1.b);
  const [L2, a2, b2] = rgbToOklab(c2.r, c2.g, c2.b);
  return 100 * Math.hypot(L1 - L2, a1 - a2, b1 - b2);
}

export interface PaletteSwatchInput {
  id: string;
  name: string;
  hex: string;
}

export interface ConfusionWarning {
  id: string;
  vision: VisionTypeId;
  visionLabel: string;
  pairAName: string;
  pairBName: string;
  message: string;
  distance: number;
}

export const INITIAL_BRAND_PALETTE: PaletteSwatchInput[] = [
  { id: "pal-iris", name: "Iris", hex: "#5846F6" },
  { id: "pal-teal", name: "Teal", hex: "#1F8C7F" },
  { id: "pal-volt", name: "Volt", hex: "#D4FF3A" },
  { id: "pal-ink", name: "Ink", hex: "#0B0B0D" },
  { id: "pal-paper", name: "Paper", hex: "#F4F2EC" },
];

/**
 * Flags pairs of originally distinct palette colours whose perceptual OKLab distance
 * collapses below threshold under any simulated colour vision type.
 */
export function findPaletteConfusionWarnings(
  palette: PaletteSwatchInput[]
): ConfusionWarning[] {
  const warnings: ConfusionWarning[] = [];
  const simsToCheck: VisionTypeInfo[] = VISION_TYPES.filter(
    (v) => v.id !== "original"
  );

  // OKLab distance threshold: <= 14 means two swatches become genuinely close and hard to tell apart
  const CLOSE_THRESHOLD = 14;
  // Ignore pairs that were already nearly identical before simulation
  const DISTINCT_ORIGINAL_MIN = 16;

  for (const simInfo of simsToCheck) {
    for (let i = 0; i < palette.length; i++) {
      for (let j = i + 1; j < palette.length; j++) {
        const a = palette[i];
        const b = palette[j];
        const origDist = oklabDistance(a.hex, b.hex);
        if (origDist < DISTINCT_ORIGINAL_MIN) continue;

        const simHexA = simulateHex(a.hex, simInfo.id);
        const simHexB = simulateHex(b.hex, simInfo.id);
        const simDist = oklabDistance(simHexA, simHexB);

        // Flag if simulated distance is close and collapsed notably relative to original separation
        if (simDist <= CLOSE_THRESHOLD && simDist < origDist * 0.72) {
          const shortVision = simInfo.id;
          const labelA = a.name.trim() || a.hex;
          const labelB = b.name.trim() || b.hex;
          warnings.push({
            id: `${simInfo.id}-${a.id}-${b.id}`,
            vision: simInfo.id,
            visionLabel: simInfo.label,
            pairAName: labelA,
            pairBName: labelB,
            distance: Math.round(simDist * 10) / 10,
            message: `${labelA} and ${labelB} look close under ${shortVision}`,
          });
        }
      }
    }
  }

  return warnings;
}

export function getSwatchTextColor(hex: string): "#0B0B0D" | "#FFFFFF" {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#FFFFFF";
  const lum =
    0.2126 * SRGB_TO_LINEAR[rgb.r] +
    0.7152 * SRGB_TO_LINEAR[rgb.g] +
    0.0722 * SRGB_TO_LINEAR[rgb.b];
  return lum > 0.36 ? "#0B0B0D" : "#FFFFFF";
}

/**
 * Applies a CVD simulation transform to every pixel of an HTMLImageElement on a client-side Canvas.
 */
export async function renderSimulatedImagePanel(
  imageElement: HTMLImageElement,
  width: number,
  height: number,
  vision: VisionTypeId
): Promise<{ dataUrl: string; blob: Blob }> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Could not initialize Canvas 2D context.");
  }

  ctx.drawImage(imageElement, 0, 0, width, height);

  if (vision !== "original") {
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    if (vision === "achromatopsia") {
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        const lum =
          0.2126 * SRGB_TO_LINEAR[data[i]] +
          0.7152 * SRGB_TO_LINEAR[data[i + 1]] +
          0.0722 * SRGB_TO_LINEAR[data[i + 2]];
        const v = linearToSrgbByte(lum);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
      }
    } else {
      const m = MACHADO_MATRICES[vision];
      const m0 = m[0], m1 = m[1], m2 = m[2];
      const m3 = m[3], m4 = m[4], m5 = m[5];
      const m6 = m[6], m7 = m[7], m8 = m[8];

      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        const lr = SRGB_TO_LINEAR[data[i]];
        const lg = SRGB_TO_LINEAR[data[i + 1]];
        const lb = SRGB_TO_LINEAR[data[i + 2]];

        data[i] = linearToSrgbByte(m0 * lr + m1 * lg + m2 * lb);
        data[i + 1] = linearToSrgbByte(m3 * lr + m4 * lg + m5 * lb);
        data[i + 2] = linearToSrgbByte(m6 * lr + m7 * lg + m8 * lb);
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((res) => {
      if (!res) {
        reject(new Error(`Failed to render ${vision} PNG.`));
        return;
      }
      resolve(res);
    }, "image/png");
  });

  const dataUrl = canvas.toDataURL("image/png");
  return { dataUrl, blob };
}
