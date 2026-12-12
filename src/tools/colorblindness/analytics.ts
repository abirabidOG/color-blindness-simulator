// Google Analytics 4 Event Tracker for Color Blindness Simulator

export function trackEvent(action: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }

  try {
    window.gtag("event", action, params);
  } catch (error) {
    console.error("Failed to send GA4 event", error);
  }
}

/**
 * Fired on each completed simulation (image upload, sample, or palette update).
 * Structured so `simulation_run` is easy to mark as a Key Event in GA4.
 */
export function trackSimulationRun(params: {
  mode: "image" | "palette";
  itemCount: number;
  source: string;
}) {
  trackEvent("simulation_run", {
    event_category: "Conversion",
    event_label:
      params.mode === "image" ? "Image Simulation Run" : "Palette Simulation Run",
    value: 1,
    simulation_mode: params.mode,
    item_count: params.itemCount,
    trigger_source: params.source,
  });
}

export function trackDownloadSimulation(params: {
  downloadType: "single_panel" | "zip_pack" | "palette_grid";
  fileName: string;
}) {
  trackEvent("download_simulation", {
    download_type: params.downloadType,
    file_name: params.fileName,
  });
}
