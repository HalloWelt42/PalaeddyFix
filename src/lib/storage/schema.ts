export type ImageMetaInfo = {
  format?: string;
  bitDepth?: number;
  channels?: "gray" | "gray-alpha" | "rgb" | "rgba" | "indexed";
  hasAlpha?: boolean;
  dpiX?: number;
  dpiY?: number;
  colorProfile?: string;
  camera?: string;
  software?: string;
  createdRaw?: string;
};

export type StoredImage = {
  id: string;
  name: string;
  mime: string;
  size: number;
  width: number;
  height: number;
  createdAt: number;
  pinned: boolean;
  blob: Blob;
  thumbBlob?: Blob;
  tags?: string[];
  note?: string;
  meta?: ImageMetaInfo;
};

export type ImageListItem = Omit<StoredImage, "blob" | "thumbBlob"> & {
  thumbUrl: string;
};

export type PaletteColor = {
  rgb: [number, number, number];
  hex: string;
  count: number;
  percent: number;
  alpha?: number;
};

export type AnalysisResult = {
  key: string;
  imageId: string;
  colorCount: number;
  algorithm: "median-cut";
  downscaleTo: number;
  alpha: AlphaMode;
  totalPixels: number;
  // Größe, in der gerechnet wurde; fehlt in älteren Einträgen
  width?: number;
  height?: number;
  colors: PaletteColor[];
  createdAt: number;
};

export type AlphaMode = "ignore" | "factor" | "keep";
export type ThemeMode = "dark" | "light" | "system";
export type CopyFormat = "hex" | "rgb" | "hsl" | "oklch" | "named";

export type Settings = {
  theme: ThemeMode;
  fontScale: number;
  alpha: AlphaMode;
  downscaleTo: number;
  defaultColorCount: number;
  copyFormat: CopyFormat;
  copyWithAlpha: boolean;
  viewerAsImage: boolean;
  viewerCheckerboard: boolean;
  dropGrid: boolean;
};

export const FONT_SCALE = { min: 0.9, max: 1.4, step: 0.1 } as const;

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  fontScale: 1,
  alpha: "ignore",
  downscaleTo: 1024,
  defaultColorCount: 16,
  copyFormat: "hex",
  copyWithAlpha: false,
  viewerAsImage: false,
  viewerCheckerboard: true,
  dropGrid: true,
};

export type PaletteSource =
  | "analysis-frequent"
  | "analysis-rare"
  | "manual"
  | "snapshot";

export type StoredPalette = {
  id: string;
  name: string;
  source: PaletteSource;
  sourceImageId?: string;
  colors: Array<[number, number, number]>;
  createdAt: number;
  pinned: boolean;
  note?: string;
};

export type WikipediaCacheEntry = {
  url: string;
  title: string;
  extract: string;
  extractHtml: string;
  articleHtml: string;
  description?: string;
  lang: string;
  thumbnail?: { source: string; width: number; height: number };
  originalImage?: { source: string; width: number; height: number };
  pageUrl?: string;
  fetchedAt: number;
};
