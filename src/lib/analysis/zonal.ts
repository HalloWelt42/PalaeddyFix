import type { AlphaMode } from "../storage/schema";

export type Zone = {
  x: number;
  y: number;
  rgb: [number, number, number];
  alpha: number;
};

export type ZoneRegion = { x: number; y: number; w: number; h: number };

export async function computeZones(
  blob: Blob,
  gridSize: number,
  region?: ZoneRegion | null,
  alpha: AlphaMode = "factor",
): Promise<Zone[]> {
  const bitmap = await createImageBitmap(blob);
  try {
    const g = Math.max(2, Math.min(32, Math.floor(gridSize)));
    const canvas =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(g, g)
        : Object.assign(document.createElement("canvas"), { width: g, height: g });
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    ctx.clearRect(0, 0, g, g);
    if (region && region.w > 0 && region.h > 0) {
      const sx = Math.max(0, Math.floor(region.x));
      const sy = Math.max(0, Math.floor(region.y));
      const sw = Math.min(bitmap.width - sx, Math.floor(region.w));
      const sh = Math.min(bitmap.height - sy, Math.floor(region.h));
      if (sw > 0 && sh > 0) {
        ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, g, g);
      } else {
        ctx.drawImage(bitmap, 0, 0, g, g);
      }
    } else {
      ctx.drawImage(bitmap, 0, 0, g, g);
    }
    const data = ctx.getImageData(0, 0, g, g).data;
    const zones: Zone[] = [];
    for (let y = 0; y < g; y++) {
      for (let x = 0; x < g; x++) {
        const i = (y * g + x) * 4;
        const r = data[i];
        const gCh = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a < 8 && alpha !== "factor") continue;
        if (alpha === "factor" && a < 255) {
          const f = a / 255;
          zones.push({
            x,
            y,
            rgb: [Math.round(r * f), Math.round(gCh * f), Math.round(b * f)],
            alpha: a,
          });
        } else {
          zones.push({ x, y, rgb: [r, gCh, b], alpha: a });
        }
      }
    }
    return zones;
  } finally {
    bitmap.close();
  }
}
