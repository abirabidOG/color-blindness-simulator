import { Link } from "react-router-dom";
import {
  Eye,
  Droplets,
  CircleDashed,
  ArrowRight,
  Contrast,
  Palette,
  Sliders,
} from "lucide-react";

interface CrossLinkItem {
  id: string;
  href: string;
  title: string;
  cta: string;
  icon: "contrast" | "palette" | "shades";
  isLive: boolean;
}

const CROSS_LINKS: CrossLinkItem[] = [
  {
    id: "contrast-checker",
    href: "/contrast-checker",
    title: "Colours survive? Now check the text contrast",
    cta: "Open Contrast Checker",
    icon: "contrast",
    isLive: true,
  },
  {
    id: "palette-extractor",
    href: "/palette-extractor",
    title: "Got colours from a photo? Check them here",
    cta: "Open Color Palette Extractor",
    icon: "palette",
    isLive: true,
  },
  {
    id: "color-shades",
    href: "/color-shades",
    title: "Need safer shades? Try Color Shades Generator",
    cta: "Open Color Shades Generator",
    icon: "shades",
    isLive: true,
  },
];

export default function SeoSection() {
  const visibleLinks = CROSS_LINKS.filter((item) => item.isLive);

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
      {/* SECTION 1: H2 Will your brand colours survive real eyes? */}
      <div className="rounded-2xl bg-[#F4F2EC] border border-[#E5E1D6] p-6 sm:p-10 space-y-6">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#176E64] border border-[#E5E1D6]">
            <span>Accessible Brand Testing</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B0B0D]">
            Will your brand colours survive real eyes?
          </h2>
          <p className="text-sm sm:text-base text-[#4F4E55] leading-relaxed">
            A chart, status badge, or brand identity that looks effortless on your monitor can
            collapse into two nearly identical olive yellows or grey shapes for colour-blind
            visitors. Testing both your final artwork and raw HEX swatches side by side reveals
            colliding pairs early—before launch.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#E5E1D6] p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#176E64]">
              Machado Transforms
            </p>
            <p className="text-sm font-bold text-[#0B0B0D]">Physiological cone math</p>
            <p className="text-xs text-[#4F4E55] leading-relaxed">
              Uses established linear-RGB colour vision simulation matrices per pixel and per swatch rather than guesswork filters.
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E5E1D6] p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#176E64]">
              Pair Warnings
            </p>
            <p className="text-sm font-bold text-[#0B0B0D]">Auto-flagged palette clashes</p>
            <p className="text-xs text-[#4F4E55] leading-relaxed">
              Automatically measures perceptual OKLab colour distance after simulation and warns when two swatches look too close.
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E5E1D6] p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#176E64]">
              Zero Uploads
            </p>
            <p className="text-sm font-bold text-[#0B0B0D]">PNG, ZIP &amp; Grid export</p>
            <p className="text-xs text-[#4F4E55] leading-relaxed">
              Download any single vision panel, all five in one ZIP archive, or export your palette comparison grid for client decks.
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 2: H2 What are the four types shown here? */}
      <div className="space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B0B0D]">
            What are the four types shown here?
          </h2>
          <p className="text-sm sm:text-base text-[#4F4E55] leading-relaxed">
            Understanding how each cone deficiency shifts hues helps you choose safe pairs.
          </p>
        </div>

        {/* 3 Short Points Required by Prompt */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-[#E5E1D6] bg-white p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#176E64]">
              <Eye className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-[#0B0B0D]">
              Red-green types are the most common
            </h3>
            <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
              Protanopia (missing red cones) and deuteranopia (missing green cones) cause reds, oranges, and greens to merge into muted yellows and olives while blues stay distinct.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E1D6] bg-white p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#176E64]">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-[#0B0B0D]">
              Blue-yellow is rarer
            </h3>
            <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
              Tritanopia (blue-yellow colour blindness) affects short-wavelength blue cones, pulling greens and blues toward teal/cyan and muting bright yellows toward light pink.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E1D6] bg-white p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#176E64]">
              <CircleDashed className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-[#0B0B0D]">
              Achromatopsia is seeing in greys
            </h3>
            <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
              Full colour blindness removes all hue perception so only luminance contrast remains—making strong dark-light separation essential for every button and icon.
            </p>
          </div>
        </div>
      </div>

      {/* CROSS-LINKS */}
      {visibleLinks.length > 0 && (
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#4F4E55] text-center">
            More Free Client-Side Tools
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {visibleLinks.map((link) => (
              <Link
                key={link.id}
                to={link.href}
                className="group rounded-2xl border border-[#E5E1D6] bg-[#F4F2EC] hover:bg-[#EBF7F5] hover:border-[#176E64]/40 p-5 flex flex-col justify-between gap-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64]"
              >
                <div className="space-y-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#176E64] border border-[#E5E1D6]">
                    {link.icon === "contrast" ? (
                      <Contrast className="h-4 w-4" aria-hidden="true" />
                    ) : link.icon === "palette" ? (
                      <Palette className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Sliders className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[#0B0B0D] group-hover:text-[#176E64] transition-colors">
                    {link.title}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#176E64]">
                  <span>{link.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
