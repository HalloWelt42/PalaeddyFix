<script lang="ts">
  import versionData from "../../../version.json";
  import { gallery } from "../stores/gallery.svelte";
  import { selection } from "../stores/selection.svelte";
  import { analysis } from "../stores/analysis.svelte";

  const version = (versionData as { version: string }).version;

  const selectedName = $derived.by(() => {
    if (!selection.id) return "-";
    const item = gallery.items.find((i) => i.id === selection.id);
    return item?.name ?? "-";
  });

  const topColor = $derived(analysis.colors[0] ?? null);

  function formatMB(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatPixels(n: number): string {
    return `${n.toLocaleString("de-DE")} px`;
  }
</script>

<footer class="footer">
  {#if analysis.running}
    <div class="progress" aria-label="Analyse-Fortschritt">
      <div class="progress-fill" style="width: {Math.max(2, analysis.progress * 100)}%;"></div>
    </div>
  {/if}

  <div class="group left">
    <span>
      <span class="dot" class:running={analysis.running}></span>
      <b>{analysis.running ? "Analyse läuft" : "Bereit"}</b>
    </span>
    <span class="sep">·</span>
    <span>v<b>{version}</b></span>
    <span class="sep">·</span>
    <span>Speicher: <b>{formatMB(gallery.usage.used)}</b></span>
  </div>

  <div class="group mid">
    {#if analysis.running}
      <span>Fortschritt: <b>{Math.round(analysis.progress * 100)} %</b></span>
    {:else if analysis.colors.length > 0}
      <span>Farben: <b>{analysis.colors.length}</b></span>
      <span class="sep">·</span>
      <span>Pixel: <b>{formatPixels(analysis.totalPixels)}</b></span>
      {#if analysis.analyzedWidth > 0}
        <span class="sep">·</span>
        <span>Analyse: <b>{analysis.analyzedWidth} × {analysis.analyzedHeight}</b></span>
      {/if}
      {#if topColor}
        <span class="sep">·</span>
        <span class="top">
          Top:
          <span class="swatch" style="background: {topColor.hex};"></span>
          <b>{topColor.hex}</b>
          <span class="pct">{topColor.percent.toFixed(1)} %</span>
        </span>
      {/if}
      {#if analysis.cached}
        <span class="sep">·</span>
        <span class="mute">Cache</span>
      {/if}
    {/if}
  </div>

  <div class="group right">
    <span>Auswahl: <b>{selectedName}</b></span>
    <span class="sep">·</span>
    <span><b>{gallery.items.length}</b> Bilder</span>
    <!-- GitHub, Sterne, Kaffeekasse und Installieren: Baustein des Appkerns, der Ablauf für GitHub Pages legt ihn dazu -->
    <seiten-fuss></seiten-fuss>
  </div>
</footer>

<style>
  .footer {
    background: var(--surface);
    border-top: 1px solid var(--border);
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    padding: 0 14px;
    gap: 14px;
    font-family: var(--font-mono);
    font-size: calc(10px * var(--schrift));
    color: var(--text-dim);
    letter-spacing: 0.5px;
    position: relative;
  }
  .progress {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--surface-2);
  }
  .progress-fill {
    height: 100%;
    background: var(--text);
    transition: width 0.18s linear;
  }
  .group {
    display: flex;
    gap: 8px;
    align-items: center;
    white-space: nowrap;
  }
  .group.mid {
    justify-content: center;
    overflow: hidden;
  }
  seiten-fuss {
    --seite-taste: var(--h-footer);
    font-size: calc(12px * var(--schrift));
    letter-spacing: 0;
    color: var(--text);
  }
  .sep {
    color: var(--text-mute);
  }
  b {
    color: var(--text);
    font-weight: 500;
  }
  .mute {
    color: var(--text-mute);
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  .dot {
    width: 6px;
    height: 6px;
    background: var(--ok);
    border-radius: 50%;
    display: inline-block;
    margin-right: 6px;
  }
  .dot.running {
    background: var(--warn);
    animation: pulse 0.9s ease-in-out infinite;
    will-change: opacity;
    transform: translateZ(0);
  }
  .top {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .top .swatch {
    display: inline-block;
    width: 10px;
    height: 10px;
    border: 1px solid var(--border-strong);
  }
  .pct {
    color: var(--text-dim);
  }
  /* Telefon: nur die Fußzeile der Seite, die Messwerte brauchen mehr Platz */
  @media (max-width: 640px) {
    .footer {
      grid-template-columns: 1fr;
      justify-items: center;
    }
    .group.left,
    .group.mid,
    .group.right > :not(seiten-fuss) {
      display: none;
    }
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }

  /* Hier stehen die Messwerte schon in Bildansicht und Farbanalyse */
  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .group.mid {
      display: none;
    }
    .footer {
      grid-template-columns: auto 1fr;
    }
    .group.right {
      justify-content: flex-end;
    }
  }
  @media (max-width: 640px) {
    .footer {
      grid-template-columns: 1fr;
    }
  }

  /* Telefon: GitHub, Kaffeekasse und Installieren stehen in den Einstellungen */
  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .footer {
      display: none;
    }
  }
</style>
