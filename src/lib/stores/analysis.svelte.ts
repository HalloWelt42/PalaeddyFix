import { analysisKey, getAnalysis, getImage, putAnalysis } from "../storage/db";
import type { PaletteColor } from "../storage/schema";
import { runAnalysis, type AnalysisOutcome } from "../analysis/runAnalysis";
import { settings } from "./settings.svelte";

export type AnalysisRegion = { x: number; y: number; w: number; h: number };

export const RARE_COLOR_COUNT = 256;

class AnalysisStore {
  colors = $state<PaletteColor[]>([]);
  totalPixels = $state<number>(0);
  analyzedWidth = $state<number>(0);
  analyzedHeight = $state<number>(0);
  running = $state<boolean>(false);
  progress = $state<number>(0);
  error = $state<string | null>(null);
  colorCount = $state<number>(settings.state.defaultColorCount);
  cached = $state<boolean>(false);
  imageId = $state<string | null>(null);

  rareColors = $state<PaletteColor[]>([]);
  rareRunning = $state<boolean>(false);
  rareProgress = $state<number>(0);
  rareCached = $state<boolean>(false);
  rareColorCount = $state<number>(RARE_COLOR_COUNT);

  setRareColorCount(n: number): void {
    this.rareColorCount = Math.max(8, Math.min(256, Math.round(n)));
  }

  // Nur der jüngste Lauf darf sein Ergebnis zeigen
  private freqRun = 0;
  private rareRun = 0;

  clear(): void {
    this.freqRun++;
    this.rareRun++;
    this.pendingFreq = null;
    this.pendingRare = null;
    this.colors = [];
    this.totalPixels = 0;
    this.analyzedWidth = 0;
    this.analyzedHeight = 0;
    this.error = null;
    this.cached = false;
    this.imageId = null;
    this.rareColors = [];
    this.rareCached = false;
  }

  setColorCount(n: number): void {
    this.colorCount = Math.max(2, Math.min(256, Math.round(n)));
  }

  async loadCached(imageId: string): Promise<boolean> {
    this.imageId = imageId;
    this.freqRun++;
    this.pendingFreq = null;
    const alpha = settings.state.alpha;
    const ds = settings.state.downscaleTo;
    const cached = await getAnalysis(imageId, this.colorCount, alpha, ds);
    this.analyzedWidth = cached?.width ?? 0;
    this.analyzedHeight = cached?.height ?? 0;
    if (cached) {
      this.colors = cached.colors;
      this.totalPixels = cached.totalPixels;
      this.cached = true;
      this.error = null;
    } else {
      this.colors = [];
      this.totalPixels = 0;
      this.cached = false;
    }
    const rareCache = await getAnalysis(imageId, this.rareColorCount, alpha, ds);
    if (rareCache) {
      this.rareColors = rareCache.colors;
      this.rareCached = true;
    } else {
      this.rareColors = [];
      this.rareCached = false;
    }
    return !!cached;
  }

  async loadRareCached(imageId: string): Promise<boolean> {
    this.rareRun++;
    this.pendingRare = null;
    const rareCache = await getAnalysis(
      imageId,
      this.rareColorCount,
      settings.state.alpha,
      settings.state.downscaleTo,
    );
    if (rareCache) {
      this.rareColors = rareCache.colors;
      this.rareCached = true;
      return true;
    }
    this.rareColors = [];
    this.rareCached = false;
    return false;
  }

  private pendingFreq: { id: string; region?: AnalysisRegion | null } | null = null;
  private pendingRare: { id: string; region?: AnalysisRegion | null } | null = null;

  async analyze(imageId: string, region?: AnalysisRegion | null): Promise<void> {
    const run = ++this.freqRun;
    if (this.running) {
      this.pendingFreq = { id: imageId, region: region ?? null };
      return;
    }
    const img = await getImage(imageId);
    if (!img) return;
    const colorCount = this.colorCount;
    const { alpha, downscaleTo } = settings.state;
    this.running = true;
    this.progress = 0;
    this.error = null;
    this.imageId = imageId;
    try {
      const outcome: AnalysisOutcome = await runAnalysis({
        blob: img.blob,
        colorCount,
        downscaleTo,
        alpha,
        region,
        onProgress: (p) => {
          this.progress = p;
        },
      });
      if (run === this.freqRun) {
        this.colors = outcome.colors;
        this.totalPixels = outcome.totalPixels;
        this.analyzedWidth = outcome.width;
        this.analyzedHeight = outcome.height;
        this.cached = false;
      }

      if (!region) {
        await putAnalysis({
          key: analysisKey(imageId, colorCount, alpha, downscaleTo),
          imageId,
          colorCount,
          algorithm: "median-cut",
          downscaleTo,
          alpha,
          totalPixels: outcome.totalPixels,
          width: outcome.width,
          height: outcome.height,
          colors: outcome.colors,
          createdAt: Date.now(),
        });
      }
    } catch (err) {
      this.error = err instanceof Error ? err.message : String(err);
    } finally {
      this.running = false;
      this.progress = 0;
      if (this.pendingFreq) {
        const p = this.pendingFreq;
        this.pendingFreq = null;
        void this.analyze(p.id, p.region);
      }
    }
  }

  async analyzeRare(imageId: string, region?: AnalysisRegion | null): Promise<void> {
    const run = ++this.rareRun;
    if (this.rareRunning) {
      this.pendingRare = { id: imageId, region: region ?? null };
      return;
    }
    const img = await getImage(imageId);
    if (!img) return;
    const targetCount = this.rareColorCount;
    const { alpha, downscaleTo } = settings.state;
    this.rareRunning = true;
    this.rareProgress = 0;
    this.error = null;
    this.imageId = imageId;
    try {
      const outcome: AnalysisOutcome = await runAnalysis({
        blob: img.blob,
        colorCount: targetCount,
        downscaleTo,
        alpha,
        region,
        onProgress: (p) => {
          this.rareProgress = p;
        },
      });
      if (run === this.rareRun) {
        this.rareColors = outcome.colors;
        this.totalPixels = outcome.totalPixels;
        this.analyzedWidth = outcome.width;
        this.analyzedHeight = outcome.height;
        this.rareCached = false;
      }

      if (!region) {
        await putAnalysis({
          key: analysisKey(imageId, targetCount, alpha, downscaleTo),
          imageId,
          colorCount: targetCount,
          algorithm: "median-cut",
          downscaleTo,
          alpha,
          totalPixels: outcome.totalPixels,
          width: outcome.width,
          height: outcome.height,
          colors: outcome.colors,
          createdAt: Date.now(),
        });
      }
    } catch (err) {
      this.error = err instanceof Error ? err.message : String(err);
    } finally {
      this.rareRunning = false;
      this.rareProgress = 0;
      if (this.pendingRare) {
        const p = this.pendingRare;
        this.pendingRare = null;
        void this.analyzeRare(p.id, p.region);
      }
    }
  }
}

export const analysis = new AnalysisStore();
