import { useState, useRef, useMemo, useEffect, type DragEvent, type ChangeEvent } from "react";
import {
  Upload,
  Sparkles,
  Download,
  FileArchive,
  AlertCircle,
  Trash2,
  Plus,
  ShieldCheck,
  Info,
  Image as ImageIcon,
  Palette,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  INITIAL_BRAND_PALETTE,
  VISION_TYPES,
  findPaletteConfusionWarnings,
  getSwatchTextColor,
  normalizeHex,
  renderSimulatedImagePanel,
  simulateHex,
  type PaletteSwatchInput,
  type VisionTypeId,
} from "./cvdMath";
import {
  createSampleChartFile,
  decodeImageFile,
  downloadSimulationZip,
  exportPaletteGridPng,
  triggerDownload,
  validateRasterUpload,
} from "./exporters";
import { trackDownloadSimulation, trackSimulationRun } from "./analytics";

type ActiveTab = "image" | "palette";

interface SimulatedPanelResult {
  vision: VisionTypeId;
  dataUrl: string;
  blob: Blob;
}

export default function ColorBlindnessTool() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("image");

  // Image mode state
  const [fileName, setFileName] = useState<string>("");
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(null);
  const [panels, setPanels] = useState<SimulatedPanelResult[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  // Palette mode state
  const [palette, setPalette] = useState<PaletteSwatchInput[]>(INITIAL_BRAND_PALETTE);
  const [hexDrafts, setHexDrafts] = useState<Record<string, string>>({});
  const [isExportingGrid, setIsExportingGrid] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const paletteTrackedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
    };
  }, []);

  const paletteWarnings = useMemo(() => findPaletteConfusionWarnings(palette), [palette]);

  const handleTabSwitch = (nextTab: ActiveTab) => {
    setActiveTab(nextTab);
    if (nextTab === "palette" && !paletteTrackedRef.current) {
      paletteTrackedRef.current = true;
      trackSimulationRun({
        mode: "palette",
        itemCount: palette.length,
        source: "tab_open",
      });
    }
  };

  const processUploadedFile = async (file: File, source: "upload" | "sample") => {
    setImageError(null);
    const check = validateRasterUpload(file);
    if (!check.valid) {
      setImageError(check.error || "Invalid image file.");
      return;
    }

    setIsProcessing(true);
    try {
      const decoded = await decodeImageFile(file);
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
      activeObjectUrlRef.current = decoded.objectUrl;

      const results = await Promise.all(
        VISION_TYPES.map(async (vInfo) => {
          const out = await renderSimulatedImagePanel(
            decoded.imageElement,
            decoded.width,
            decoded.height,
            vInfo.id
          );
          return {
            vision: vInfo.id,
            dataUrl: out.dataUrl,
            blob: out.blob,
          };
        })
      );

      setFileName(file.name);
      setImageDims({ w: decoded.width, h: decoded.height });
      setPanels(results);
      trackSimulationRun({
        mode: "image",
        itemCount: results.length,
        source,
      });
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : "Could not process uploaded image."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processUploadedFile(e.target.files[0], "upload");
    }
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUploadedFile(e.dataTransfer.files[0], "upload");
    }
  };

  const handleTrySampleImage = async () => {
    setImageError(null);
    try {
      const sampleFile = await createSampleChartFile();
      await processUploadedFile(sampleFile, "sample");
    } catch {
      setImageError("Could not build sample graphic.");
    }
  };

  const handleClearImage = () => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
    setPanels([]);
    setFileName("");
    setImageDims(null);
    setImageError(null);
  };

  const handleDownloadSinglePanel = (panel: SimulatedPanelResult) => {
    const base = (fileName || "image").replace(/\.[^/.]+$/, "");
    const outName = `${base}-${panel.vision}.png`;
    triggerDownload(panel.blob, outName);
    trackDownloadSimulation({ downloadType: "single_panel", fileName: outName });
  };

  const handleDownloadAllZip = async () => {
    if (panels.length === 0) return;
    setIsZipping(true);
    try {
      const zipName = await downloadSimulationZip(panels, fileName || "brand-graphic");
      trackDownloadSimulation({ downloadType: "zip_pack", fileName: zipName });
    } catch {
      setImageError("Could not package ZIP archive.");
    } finally {
      setIsZipping(false);
    }
  };

  // Palette controls handlers
  const handlePalettePicker = (id: string, hex: string) => {
    const normalized = normalizeHex(hex) || "#5846F6";
    setHexDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setPalette((prev) => prev.map((c) => (c.id === id ? { ...c, hex: normalized } : c)));
    trackSimulationRun({ mode: "palette", itemCount: palette.length, source: "picker" });
  };

  const handlePaletteHexInput = (id: string, val: string) => {
    setHexDrafts((prev) => ({ ...prev, [id]: val }));
    const parsed = normalizeHex(val);
    if (parsed) {
      setPalette((prev) => prev.map((c) => (c.id === id ? { ...c, hex: parsed } : c)));
      trackSimulationRun({ mode: "palette", itemCount: palette.length, source: "hex" });
    }
  };

  const handlePaletteHexBlur = (id: string) => {
    setHexDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handlePaletteNameChange = (id: string, name: string) => {
    setPalette((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
  };

  const handleAddPaletteColor = () => {
    if (palette.length >= 6) return;
    const fallbacks = ["#DC2626", "#16A34A", "#2563EB", "#EAB308", "#EC4899"];
    const nextColor: PaletteSwatchInput = {
      id: `pal-${Date.now().toString(36)}`,
      name: `Colour ${palette.length + 1}`,
      hex: fallbacks[palette.length % fallbacks.length],
    };
    const next = [...palette, nextColor];
    setPalette(next);
    trackSimulationRun({ mode: "palette", itemCount: next.length, source: "add" });
  };

  const handleRemovePaletteColor = (id: string) => {
    if (palette.length <= 2) return;
    const next = palette.filter((c) => c.id !== id);
    setPalette(next);
    trackSimulationRun({ mode: "palette", itemCount: next.length, source: "remove" });
  };

  const handleDownloadPaletteGrid = async () => {
    setIsExportingGrid(true);
    try {
      const { fileName: outName } = await exportPaletteGridPng(palette);
      trackDownloadSimulation({ downloadType: "palette_grid", fileName: outName });
    } finally {
      setIsExportingGrid(false);
    }
  };

  return (
    <section
      aria-label="Color Blindness Simulator Workspace"
      className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6"
    >
      {/* Two Entry Tabs */}
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Simulation input mode"
          className="inline-flex rounded-full border border-[#E5E1D6] bg-[#F4F2EC] p-1.5 gap-1.5"
        >
          <button
            type="button"
            role="tab"
            data-testid="tab-image"
            aria-selected={activeTab === "image"}
            onClick={() => handleTabSwitch("image")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64] ${
              activeTab === "image"
                ? "bg-[#176E64] text-white shadow-xs"
                : "text-[#4F4E55] hover:text-[#0B0B0D]"
            }`}
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            <span>Check an image</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-palette"
            aria-selected={activeTab === "palette"}
            onClick={() => handleTabSwitch("palette")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64] ${
              activeTab === "palette"
                ? "bg-[#176E64] text-white shadow-xs"
                : "text-[#4F4E55] hover:text-[#0B0B0D]"
            }`}
          >
            <Palette className="h-4 w-4" aria-hidden="true" />
            <span>Check palette colours</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CHECK AN IMAGE */}
      {activeTab === "image" ? (
        <div className="space-y-6">
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Upload PNG or JPG image up to 10 MB"
          />

          {imageError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm text-red-800 font-medium"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
              <span>{imageError}</span>
            </div>
          )}

          {panels.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E1D6] bg-white p-5 sm:p-8 shadow-xs max-w-4xl mx-auto">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                aria-label="Drag and drop a PNG or JPG image here or press Enter to browse files"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-14 text-center transition-all flex flex-col items-center justify-center gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64] ${
                  isDragging
                    ? "border-[#176E64] bg-[#EBF7F5]/60"
                    : "border-[#E5E1D6] bg-[#F4F2EC]/50 hover:border-[#176E64] hover:bg-[#F4F2EC]"
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF7F5] text-[#176E64] border border-[#176E64]/20">
                  <Upload className="h-7 w-7" aria-hidden="true" />
                </div>

                <div className="space-y-2 max-w-md">
                  <p className="text-base sm:text-lg font-bold text-[#0B0B0D]">
                    Drop your PNG or JPG graphic here, or click to browse
                  </p>
                  <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
                    Accepts <strong className="text-[#0B0B0D]">PNG and JPG</strong> up to{" "}
                    <strong className="text-[#0B0B0D]">10 MB</strong>. Processed locally via Canvas.
                  </p>
                </div>

                <div
                  className="flex flex-wrap items-center justify-center gap-3 pt-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    data-testid="browse-image-btn"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-2 rounded-full bg-[#176E64] hover:bg-[#115E59] text-white px-6 py-3 text-sm font-bold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64]"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>{isProcessing ? "Simulating..." : "Browse Files"}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="try-sample-image-btn"
                    onClick={handleTrySampleImage}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-2 rounded-full border border-[#E5E1D6] bg-white hover:border-[#176E64] hover:text-[#176E64] text-[#0B0B0D] px-5 py-3 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64]"
                  >
                    <Sparkles className="h-4 w-4 text-[#176E64]" aria-hidden="true" />
                    <span>Try a sample image</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Image Toolbar */}
              <div className="rounded-2xl border border-[#E5E1D6] bg-white p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-[#0B0B0D] truncate">
                    {fileName}
                  </p>
                  {imageDims && (
                    <p className="text-xs text-[#4F4E55]">
                      {imageDims.w}×{imageDims.h} px • 5 comparison views rendered in browser
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E1D6] bg-[#F4F2EC] hover:border-[#176E64] px-4 py-2 text-xs font-bold text-[#0B0B0D] transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Change Image</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E1D6] bg-white hover:border-red-300 hover:text-red-700 px-4 py-2 text-xs font-bold text-[#4F4E55] transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>

                  <button
                    type="button"
                    data-testid="download-all-zip-btn"
                    onClick={handleDownloadAllZip}
                    disabled={isZipping}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#176E64] hover:bg-[#115E59] disabled:opacity-60 text-white px-5 py-2.5 text-xs sm:text-sm font-bold shadow-xs transition-colors"
                  >
                    <FileArchive className="h-4 w-4" aria-hidden="true" />
                    <span>{isZipping ? "Packaging ZIP..." : "Download All as ZIP"}</span>
                  </button>
                </div>
              </div>

              {/* 5 Side-by-Side Image Panels */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {VISION_TYPES.map((vInfo) => {
                  const panel = panels.find((p) => p.vision === vInfo.id);
                  if (!panel) return null;
                  return (
                    <div
                      key={vInfo.id}
                      data-testid={`image-panel-${vInfo.id}`}
                      className="rounded-2xl border border-[#E5E1D6] bg-white p-4 shadow-xs flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <h3 className="text-sm font-extrabold text-[#0B0B0D]">
                            {vInfo.label}
                          </h3>
                          <p className="text-xs text-[#4F4E55] leading-relaxed">
                            {vInfo.description}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#E5E1D6] bg-[#F4F2EC]/50 p-2 flex items-center justify-center h-52 overflow-hidden">
                          <img
                            src={panel.dataUrl}
                            alt={`${fileName} rendered under ${vInfo.altSummary}`}
                            className="max-h-full max-w-full object-contain rounded-lg"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`download-panel-${vInfo.id}`}
                        onClick={() => handleDownloadSinglePanel(panel)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E5E1D6] bg-[#F4F2EC] hover:border-[#176E64] hover:bg-[#EBF7F5] text-[#0B0B0D] px-4 py-2 text-xs font-bold transition-colors"
                      >
                        <Download className="h-3.5 w-3.5 text-[#176E64]" aria-hidden="true" />
                        <span>Download PNG</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: CHECK PALETTE COLOURS */
        <div className="space-y-6">
          {/* Palette Editor Card */}
          <div className="rounded-2xl border border-[#E5E1D6] bg-white p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0B0B0D]">
                  Brand Palette ({palette.length} of 6 colours)
                </h2>
                <p className="text-xs text-[#4F4E55]">
                  Edit your swatches or add up to 6 colours to spot pairs that merge.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {palette.length < 6 && (
                  <button
                    type="button"
                    data-testid="add-palette-color-btn"
                    onClick={handleAddPaletteColor}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E1D6] bg-[#F4F2EC] hover:border-[#176E64] px-4 py-2 text-xs font-bold text-[#0B0B0D] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#176E64]" aria-hidden="true" />
                    <span>Add colour</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="download-palette-grid-btn"
                  onClick={handleDownloadPaletteGrid}
                  disabled={isExportingGrid}
                  className="inline-flex items-center gap-2 rounded-full bg-[#176E64] hover:bg-[#115E59] disabled:opacity-60 text-white px-5 py-2 text-xs sm:text-sm font-bold shadow-xs transition-colors"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isExportingGrid ? "Exporting..." : "Download Grid PNG"}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {palette.map((swatch, idx) => {
                const draft = hexDrafts[swatch.id] ?? swatch.hex;
                return (
                  <div
                    key={swatch.id}
                    data-testid={`palette-input-row-${idx}`}
                    className="rounded-2xl border border-[#E5E1D6] bg-[#F4F2EC]/50 p-3 flex items-center gap-2.5"
                  >
                    <input
                      type="color"
                      value={swatch.hex}
                      onChange={(e) => handlePalettePicker(swatch.id, e.target.value)}
                      aria-label={`Colour picker for swatch ${idx + 1} (${swatch.name})`}
                      className="h-10 w-11 cursor-pointer rounded-xl border border-[#E5E1D6] bg-white p-0.5 shrink-0"
                    />

                    <div className="flex-1 min-w-0 grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={swatch.name}
                        onChange={(e) => handlePaletteNameChange(swatch.id, e.target.value)}
                        aria-label={`Name for swatch ${idx + 1}`}
                        placeholder="Name"
                        className="rounded-xl border border-[#E5E1D6] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0B0B0D] focus:border-[#176E64] focus:outline-none min-w-0"
                      />
                      <input
                        type="text"
                        value={draft}
                        data-testid={`palette-hex-${idx}`}
                        onChange={(e) => handlePaletteHexInput(swatch.id, e.target.value)}
                        onBlur={() => handlePaletteHexBlur(swatch.id)}
                        aria-label={`HEX code for swatch ${idx + 1}`}
                        spellCheck={false}
                        className="rounded-xl border border-[#E5E1D6] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#0B0B0D] focus:border-[#176E64] focus:outline-none min-w-0"
                      />
                    </div>

                    {palette.length > 2 && (
                      <button
                        type="button"
                        data-testid={`remove-palette-${idx}`}
                        onClick={() => handleRemovePaletteColor(swatch.id)}
                        aria-label={`Remove swatch ${swatch.name}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5E1D6] bg-white text-[#4F4E55] hover:border-red-300 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Side-by-Side Palette Panels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {VISION_TYPES.map((vInfo) => (
              <div
                key={vInfo.id}
                data-testid={`palette-panel-${vInfo.id}`}
                className="rounded-2xl border border-[#E5E1D6] bg-white p-4 shadow-xs space-y-3"
              >
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-[#0B0B0D]">
                    {vInfo.label}
                  </h3>
                  <p className="text-[11px] text-[#4F4E55] leading-snug">
                    {vInfo.description}
                  </p>
                </div>

                <div className="space-y-2">
                  {palette.map((swatch, sIdx) => {
                    const simHex = simulateHex(swatch.hex, vInfo.id);
                    const ink = getSwatchTextColor(simHex);
                    return (
                      <div
                        key={swatch.id}
                        data-testid={`sim-swatch-${vInfo.id}-${sIdx}`}
                        aria-label={`${swatch.name} simulated as ${simHex} under ${vInfo.label}`}
                        className="rounded-xl border border-[#0B0B0D]/10 px-3 py-2.5 flex items-center justify-between gap-2"
                        style={{ backgroundColor: simHex, color: ink }}
                      >
                        <span className="text-xs font-bold truncate">
                          {swatch.name || `Colour ${sIdx + 1}`}
                        </span>
                        <span className="font-mono text-[11px] font-bold shrink-0">
                          {simHex}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Pairwise Collision Warnings Under the Palette Grid */}
          <div
            data-testid="palette-warnings-box"
            className={`rounded-2xl border p-5 space-y-2.5 ${
              paletteWarnings.length > 0
                ? "border-amber-300 bg-amber-50/70"
                : "border-[#176E64]/30 bg-[#EBF7F5]/60"
            }`}
          >
            {paletteWarnings.length > 0 ? (
              <>
                <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>Close Colour Pairs Flagged ({paletteWarnings.length})</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-amber-950 list-disc pl-5">
                  {paletteWarnings.map((w) => (
                    <li key={w.id} data-testid="palette-warning-item">
                      {w.message}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div
                data-testid="palette-safe-message"
                className="flex items-center gap-2 text-[#115E59] font-bold text-xs sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#176E64]" aria-hidden="true" />
                <span>
                  All colour pairs remain visually distinct across all four colour-vision simulations.
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Honest Note & Privacy Badge under the tool */}
      <div className="space-y-3 pt-1">
        <div className="rounded-2xl border border-[#E5E1D6] bg-[#F4F2EC] p-4 flex items-start gap-3 max-w-3xl mx-auto">
          <Info className="h-4 w-4 shrink-0 text-[#176E64] mt-0.5" aria-hidden="true" />
          <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
            This is a simulation for design checking, not a medical test. It shows roughly how colours shift, so you can spot problems before your customers do. Pair it with a contrast check for text.
          </p>
        </div>

        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E1D6] bg-[#F4F2EC] px-4 py-2 text-xs font-semibold text-[#4F4E55] text-center">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#176E64]" aria-hidden="true" />
            <span>
              100% private. Your image is processed in your browser and never uploaded.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
