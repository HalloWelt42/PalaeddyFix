<script lang="ts">
  import Icon from "../ui/Icon.svelte";
  import StackedBar from "../ui/StackedBar.svelte";
  import Segmented from "../ui/Segmented.svelte";
  import InfoLink from "../ui/InfoLink.svelte";
  import PromptModal from "../ui/PromptModal.svelte";
  import WorkingPaletteBar from "../WorkingPaletteBar.svelte";
  import { selection } from "../../stores/selection.svelte";
  import { analysis } from "../../stores/analysis.svelte";
  import { settings } from "../../stores/settings.svelte";
  import { gallery } from "../../stores/gallery.svelte";
  import { palettes } from "../../stores/palettes.svelte";
  import { picker } from "../../stores/picker.svelte";
  import { ui } from "../../stores/ui.svelte";
  import { formatColor, formatColorA, isLight } from "../../analysis/convert";
  import type { RGB } from "../../analysis/convert";

  function fmt(rgb: RGB, alpha: number | undefined): string {
    return settings.state.copyWithAlpha
      ? formatColorA(rgb, alpha ?? 255, settings.state.copyFormat)
      : formatColor(rgb, settings.state.copyFormat);
  }
  import { pickDistinctColors } from "../../analysis/distinct";
  import { sortColors, SORT_OPTIONS, type SortMode } from "../../analysis/sort";
  import { computeZones, type Zone } from "../../analysis/zonal";
  import { dedupePerceptually } from "../../analysis/dedupe";
  import { rgbToHex } from "../../analysis/convert";
  import { getImage } from "../../storage/db";
  import type { CopyFormat, PaletteColor, PaletteSource } from "../../storage/schema";

  type TabKey = "frequent" | "rare" | "distinct" | "zonal" | "einzel";
  let activeTab = $state<TabKey>("frequent");

  $effect(() => {
    picker.setActive(activeTab === "einzel");
    return () => picker.setActive(false);
  });
  let distinctCount = $state<number>(8);
  let sortMode = $state<SortMode>("count");
  let zonalGrid = $state<number>(8);
  let zones = $state<Zone[]>([]);
  let zonalRunning = $state<boolean>(false);
  let zonalImageId = $state<string | null>(null);

  $effect(() => {
    const id = selection.id;
    const grid = zonalGrid;
    const region = selection.region;
    const alpha = settings.state.alpha;
    if (!id) {
      zones = [];
      zonalImageId = null;
      return;
    }
    void (async () => {
      zonalRunning = true;
      try {
        const img = await getImage(id);
        if (!img) return;
        const result = await computeZones(img.blob, grid, region, alpha);
        zones = result;
        zonalImageId = id;
      } catch {
        zones = [];
      } finally {
        zonalRunning = false;
      }
    })();
  });

  const zonalPalette = $derived<PaletteColor[]>(
    zones.map((z) => {
      const pc: PaletteColor = {
        rgb: z.rgb,
        hex: rgbToHex(z.rgb),
        count: 1,
        percent: 100 / Math.max(1, zones.length),
      };
      if (z.alpha < 255) pc.alpha = z.alpha;
      return pc;
    }),
  );

  const einzelPalette = $derived<PaletteColor[]>(
    palettes.working.map((rgb) => ({
      rgb,
      hex: rgbToHex(rgb),
      count: 1,
      percent: 100 / palettes.working.length,
    })),
  );

  function onSortChange(v: SortMode): void {
    sortMode = v;
  }

  let flash = $state<string | null>(null);
  let flashTimer: ReturnType<typeof setTimeout> | null = null;

  const DEBOUNCE_MS = 350;
  let freqTimer: ReturnType<typeof setTimeout> | null = null;
  let rareTimer: ReturnType<typeof setTimeout> | null = null;

  async function onFrequentCount(e: Event): Promise<void> {
    const v = Number((e.target as HTMLInputElement).value);
    analysis.setColorCount(v);
    if (!selection.id) return;
    const region = selection.region;
    if (freqTimer) clearTimeout(freqTimer);
    if (region) {
      freqTimer = setTimeout(() => {
        if (selection.id && !analysis.running) void analysis.analyze(selection.id, selection.region);
      }, DEBOUNCE_MS);
      return;
    }
    const hadCache = await analysis.loadCached(selection.id);
    if (!hadCache) {
      freqTimer = setTimeout(() => {
        if (selection.id && !analysis.running) void analysis.analyze(selection.id);
      }, DEBOUNCE_MS);
    }
  }

  async function onRareCount(e: Event): Promise<void> {
    const v = Number((e.target as HTMLInputElement).value);
    analysis.setRareColorCount(v);
    if (!selection.id) return;
    const region = selection.region;
    if (rareTimer) clearTimeout(rareTimer);
    if (region) {
      rareTimer = setTimeout(() => {
        if (selection.id && !analysis.rareRunning) void analysis.analyzeRare(selection.id, selection.region);
      }, DEBOUNCE_MS);
      return;
    }
    const hadCache = await analysis.loadRareCached(selection.id);
    if (!hadCache) {
      rareTimer = setTimeout(() => {
        if (selection.id && !analysis.rareRunning) void analysis.analyzeRare(selection.id);
      }, DEBOUNCE_MS);
    }
  }

  async function copyColor(c: PaletteColor): Promise<void> {
    const val = fmt(c.rgb, c.alpha);
    try {
      await navigator.clipboard.writeText(val);
    } catch {
      /* ignore */
    }
    showFlash(val);
  }

  function onFormatChange(v: CopyFormat): void {
    settings.setCopyFormat(v);
  }

  function showFlash(msg: string): void {
    flash = msg;
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = null), 1400);
  }

  const formatOptions: { value: CopyFormat; label: string }[] = [
    { value: "hex", label: "HEX" },
    { value: "rgb", label: "RGB" },
    { value: "hsl", label: "HSL" },
    { value: "oklch", label: "OKLCH" },
    { value: "named", label: "Named" },
  ];

  const rareBase = $derived([...analysis.rareColors].slice().reverse());

  const distinctPool = $derived.by(() => {
    if (analysis.rareColors.length >= 32) return analysis.rareColors;
    return analysis.colors;
  });
  const distinctBase = $derived(
    distinctPool.length > 0 ? pickDistinctColors(distinctPool, distinctCount) : [],
  );

  const freqDisplay = $derived(
    sortMode === "count" ? analysis.colors : sortColors(analysis.colors, sortMode),
  );
  const rareDisplay = $derived(
    sortMode === "count" ? rareBase : sortColors(rareBase, sortMode),
  );
  const distinctDisplay = $derived(
    sortMode === "count" ? distinctBase : sortColors(distinctBase, sortMode),
  );

  const currentItem = $derived(gallery.items.find((i) => i.id === selection.id));

  function defaultPaletteName(source: PaletteSource): string {
    const base = currentItem?.name?.replace(/\.[^.]+$/, "") ?? "Palette";
    if (source === "analysis-frequent") return `${base} - Häufigste`;
    if (source === "analysis-rare") return `${base} - Seltenste`;
    return base;
  }

  let saveOpen = $state<boolean>(false);
  let saveDefault = $state<string>("");
  let pendingSource = $state<PaletteSource>("manual");
  let pendingColors = $state<PaletteColor[]>([]);

  function saveAsPalette(source: PaletteSource, colors: PaletteColor[]): void {
    if (colors.length === 0) return;
    pendingSource = source;
    pendingColors = colors;
    saveDefault = defaultPaletteName(source);
    saveOpen = true;
  }

  async function confirmSave(name: string): Promise<void> {
    saveOpen = false;
    if (!name.trim()) return;
    await palettes.saveFromColors(
      name.trim(),
      pendingColors,
      pendingSource,
      selection.id ?? undefined,
    );
    showFlash(`Palette "${name.trim()}" gespeichert`);
  }

  function onColorDragStart(c: PaletteColor, e: DragEvent): void {
    if (!e.dataTransfer) return;
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData(
      "application/x-palaeddy-color",
      JSON.stringify({ rgb: c.rgb, hex: c.hex }),
    );
    e.dataTransfer.setData("text/plain", c.hex);
  }
</script>

{#if !selection.id}
  <div class="empty">
    <Icon name="droplet" size={32} />
    <p>Kein Bild ausgewählt.</p>
    <p class="sub">Öffne ein Bild, um Farben zu analysieren.</p>
  </div>
{:else}
  <div class="tabs">
    <button
      type="button"
      class="tab"
      class:active={activeTab === "frequent"}
      onclick={() => (activeTab = "frequent")}
    >
      Häufigste
    </button>
    <button
      type="button"
      class="tab"
      class:active={activeTab === "rare"}
      onclick={() => (activeTab = "rare")}
    >
      Seltenste
    </button>
    <button
      type="button"
      class="tab"
      class:active={activeTab === "distinct"}
      onclick={() => (activeTab = "distinct")}
    >
      Kontrastreich
    </button>
    <button
      type="button"
      class="tab"
      class:active={activeTab === "zonal"}
      onclick={() => (activeTab = "zonal")}
    >
      Zonal
    </button>
    <button
      type="button"
      class="tab"
      class:active={activeTab === "einzel"}
      onclick={() => (activeTab = "einzel")}
    >
      Einzel
    </button>
  </div>

  {#if activeTab !== "zonal" && activeTab !== "einzel"}
    <div class="sort-row">
      <span class="sort-label">Sortierung</span>
      <Segmented options={SORT_OPTIONS} value={sortMode} onchange={onSortChange} />
    </div>
  {/if}

  {#if activeTab === "einzel"}
    <div class="tab-panel">
      <p class="hint-inline">
        Klicke Pixel für Pixel ins Bild, um eine eigene Palette zu sammeln.
        Duplikate werden erkannt. Mit dem Löschmodus kannst du Farben per
        Klick auf den Swatch wieder entfernen.
      </p>

      <div class="status-bar" class:on={picker.active}>
        <span class="status-label">
          {#if !picker.active}
            Aktiviere den Einzel-Tab - klicke dann Pixel im Bild
          {:else if picker.lastDuplicate}
            {picker.lastDuplicate} ist bereits in der Palette
          {:else if picker.deleteMode}
            Löschmodus: Klick auf Swatch entfernt ihn
          {:else}
            Bereit - klicke Farben im Bild zum Sammeln
          {/if}
        </span>
      </div>

      <div class="between">
        <span class="count">{palettes.working.length} Farben gesammelt</span>
        <div class="actions">
          <button
            type="button"
            class="save"
            class:active-danger={picker.deleteMode}
            title="Löschmodus ein/aus"
            onclick={() => picker.toggleDelete()}
          >
            <Icon name="trash" size={11} />
            {picker.deleteMode ? "Löschen an" : "Löschen"}
          </button>
          <button
            type="button"
            class="save"
            title="Alle Farben aus der Arbeitspalette entfernen"
            onclick={() => palettes.workingClear()}
          >
            Leeren
          </button>
          {#if palettes.working.length > 0}
            <button
              type="button"
              class="save"
              title="Als eigene Palette speichern"
              onclick={() => saveAsPalette("manual", einzelPalette)}
            >
              <Icon name="star" size={11} /> Speichern
            </button>
            <button
              type="button"
              class="save"
              title="Gesammelte Farben exportieren"
              onclick={() => ui.openExport("working")}
            >
              <Icon name="download" size={11} /> Export
            </button>
          {/if}
        </div>
      </div>

      {#if palettes.working.length > 0}
        <ul class="colors">
          {#each palettes.working as rgb, i (i + "-" + rgbToHex(rgb))}
            {@const hex = rgbToHex(rgb)}
            <li>
              <button
                type="button"
                class="color-btn"
                class:picker-del={picker.deleteMode}
                title={picker.deleteMode
                  ? `${hex} entfernen`
                  : `${hex} kopieren`}
                style="--sw: {hex};"
                onclick={() => {
                  if (picker.deleteMode) palettes.workingRemoveAt(i);
                  else copyColor({ rgb, hex, count: 1, percent: 0 });
                }}
              >
                <span class="swatch"></span>
                <span class={["vals", { same: fmt(rgb, undefined) === hex }]}>
                  <span class="hex">{hex}</span>
                  <span class="fmt">{fmt(rgb, undefined)}</span>
                </span>
                <span class="rank">#{i + 1}</span>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <div class="hint">
          Noch keine Farben. Klick Pixel im Bild, um sie hier zu sammeln.
        </div>
      {/if}
    </div>
  {:else if activeTab === "zonal"}
    <div class="tab-panel">
      <div class="control-row">
        <label class="k" for="cc-zonal">Raster</label>
        <input
          id="cc-zonal"
          type="range"
          min="2"
          max="24"
          step="1"
          bind:value={zonalGrid}
        />
        <span class="n">{zonalGrid}×{zonalGrid}</span>
      </div>

      <p class="hint-inline">
        <InfoLink topic="zonal">Zonale Analyse</InfoLink>: Bild in {zonalGrid}×{zonalGrid}
        Zellen geteilt, pro Zelle der Farbdurchschnitt - zeigt räumliche
        Verteilung der Farben.
        {#if selection.region}
          Aktuell auf Bereich {selection.region.w}×{selection.region.h} beschränkt.
        {/if}
      </p>

      <div class="wp-inline">
        <WorkingPaletteBar compact={true} />
      </div>

      <div class="status-bar">
        <span class="status-label">
          {#if zonalRunning}
            Berechne …
          {:else if zones.length > 0}
            {zones.length} Zonen, gespeichert wird nach Delta E entdupliziert
          {:else}
            Erst ein Bild auswählen
          {/if}
        </span>
      </div>

      {#if zones.length > 0}
        <div
          class="zonal-grid"
          style="--zonal-grid: {zonalGrid}; grid-template-columns: repeat({zonalGrid}, 1fr); grid-template-rows: repeat({zonalGrid}, 1fr);"
        >
          {#each zones as z, i (i + "-" + z.x + "-" + z.y)}
            {@const hex = rgbToHex(z.rgb)}
            <button
              type="button"
              class="zone"
              style="background: {hex};"
              title={hex}
              onclick={() => copyColor({ rgb: z.rgb, hex, count: 1, percent: 0 })}
              aria-label={`Zone ${z.x + 1}/${z.y + 1}: ${hex}`}
            ></button>
          {/each}
        </div>

        {@const zonalDedup = dedupePerceptually(zonalPalette, 3)}
        <div class="between">
          <span class="count">{zones.length} Zonen → {zonalDedup.length} Farben</span>
          <div class="actions">
            <button
              type="button"
              class="save"
              title="Zu Arbeitspalette hinzufügen (kumulierend)"
              onclick={() => {
                for (const c of zonalDedup) palettes.workingAdd(c.rgb);
                showFlash(`${zonalDedup.length} Farben zur Arbeitspalette`);
              }}
            >
              <Icon name="plus" size={11} /> Arbeitspalette
            </button>
            <button
              type="button"
              class="save"
              title="Deduplizierte Zonenfarben direkt als Palette speichern"
              onclick={() => void saveAsPalette("manual", zonalDedup)}
            >
              <Icon name="star" size={11} /> Speichern
            </button>
          </div>
        </div>
      {/if}
    </div>
  {:else if activeTab === "distinct"}
    <div class="tab-panel">
      <div class="control-row">
        <label class="k" for="cc-dist">Anzahl</label>
        <input
          id="cc-dist"
          type="range"
          min="2"
          max="32"
          step="1"
          bind:value={distinctCount}
        />
        <span class="n">{distinctCount}</span>
      </div>

      <div class="status-bar">
        <span class="status-label">
          {#if distinctPool.length === 0}
            Erst Analyse durchlaufen lassen
          {:else if distinctPool === analysis.rareColors}
            Farthest-Point-Sampling aus {distinctPool.length} Ausreißer-Farben
          {:else}
            Farthest-Point-Sampling aus {distinctPool.length} Häufigste-Farben
          {/if}
        </span>
      </div>

      {#if distinctDisplay.length > 0}
        <StackedBar colors={distinctDisplay} />
        <div class="between">
          <span class="count">{distinctDisplay.length} Farben, maximal verschieden</span>
          <div class="actions">
            <button
              type="button"
              class="save"
              title="Als eigene Palette speichern"
              onclick={() => void saveAsPalette("manual", distinctDisplay)}
            >
              <Icon name="star" size={11} /> Speichern
            </button>
            <Segmented
              options={formatOptions}
              value={settings.state.copyFormat}
              onchange={onFormatChange}
            />
            <button
              type="button"
              class="alpha-toggle"
              class:on={settings.state.copyWithAlpha}
              title={settings.state.copyWithAlpha ? "Alpha im Format: an" : "Alpha im Format: aus"}
              onclick={() => settings.setCopyWithAlpha(!settings.state.copyWithAlpha)}
            >α</button>
          </div>
        </div>
        <ul class="colors">
          {#each distinctDisplay as c, i (i + "-d-" + c.hex)}
            <li>
              <button
                type="button"
                class="color-btn"
                onclick={() => copyColor(c)}
                title="Klick kopiert, Ziehen legt Farbe in die Arbeitspalette"
                style="--sw: {c.hex};"
                draggable="true"
                ondragstart={(e) => onColorDragStart(c, e)}
              >
                <span class="swatch"></span>
                <span class={["vals", { same: fmt(c.rgb, c.alpha) === c.hex }]}>
                  <span class="hex">{c.hex}</span>
                  <span class="fmt">{fmt(c.rgb, c.alpha)}</span>
                </span>
                <span class="rank">#{i + 1}</span>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <div class="hint">
          Wählt per
          <InfoLink topic="cie2000">Delta E (CIE2000)</InfoLink>
          eine Teilmenge, die sich perzeptiv maximal voneinander unterscheidet -
          nützlich für Labels, Diagramme oder Kategorien.
        </div>
      {/if}
    </div>
  {:else if activeTab === "frequent"}
    <div class="tab-panel">
      <div class="control-row">
        <label class="k" for="cc-freq">Farben</label>
        <input
          id="cc-freq"
          type="range"
          min="2"
          max="256"
          step="1"
          value={analysis.colorCount}
          oninput={onFrequentCount}
        />
        <span class="n">{analysis.colorCount}</span>
      </div>

      <div class="status-bar" class:on={analysis.running} class:region={!!selection.region}>
        <span class="status-progress" style="width: {analysis.running ? analysis.progress * 100 : 0}%"></span>
        <span class="status-label">
          {#if selection.region}
            Bereich {selection.region.w}×{selection.region.h} -
            {#if analysis.running}läuft {Math.round(analysis.progress * 100)} %{:else}aktuell{/if}
          {:else if analysis.running}
            Analyse läuft {Math.round(analysis.progress * 100)} %
          {:else if analysis.cached && analysis.colors.length > 0}
            Aus Cache · automatisch aktualisiert
          {:else if analysis.colors.length > 0}
            Aktuell · Slider bewegt sich, Analyse folgt automatisch
          {:else}
            Wird automatisch analysiert, sobald du den Slider bewegst
          {/if}
        </span>
      </div>

      {#if freqDisplay.length > 0}
        <StackedBar colors={freqDisplay} />
        <div class="between">
          <span class="count">{freqDisplay.length} Farben</span>
          <div class="actions">
            <button
              type="button"
              class="save"
              title="Als eigene Palette speichern"
              onclick={() => void saveAsPalette("analysis-frequent", freqDisplay)}
            >
              <Icon name="star" size={11} /> Speichern
            </button>
            <Segmented
              options={formatOptions}
              value={settings.state.copyFormat}
              onchange={onFormatChange}
            />
            <button
              type="button"
              class="alpha-toggle"
              class:on={settings.state.copyWithAlpha}
              title={settings.state.copyWithAlpha ? "Alpha im Format: an" : "Alpha im Format: aus"}
              onclick={() => settings.setCopyWithAlpha(!settings.state.copyWithAlpha)}
            >α</button>
          </div>
        </div>
        <ul class="colors">
          {#each freqDisplay as c, i (i + "-f-" + c.hex)}
            <li>
              <button
                type="button"
                class="color-btn"
                onclick={() => copyColor(c)}
                title="Klick kopiert, Ziehen legt Farbe in die Arbeitspalette"
                style="--sw: {c.hex};"
                draggable="true"
                ondragstart={(e) => onColorDragStart(c, e)}
              >
                <span class="swatch"></span>
                <span class={["vals", { same: fmt(c.rgb, c.alpha) === c.hex }]}>
                  <span class="hex">{c.hex}</span>
                  <span class="fmt">{fmt(c.rgb, c.alpha)}</span>
                </span>
                <span class="pct">{c.percent.toFixed(2)} %</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {:else}
    <div class="tab-panel">
      <div class="control-row">
        <label class="k" for="cc-rare">Buckets</label>
        <input
          id="cc-rare"
          type="range"
          min="8"
          max="256"
          step="1"
          value={analysis.rareColorCount}
          oninput={onRareCount}
        />
        <span class="n">{analysis.rareColorCount}</span>
      </div>

      <div class="status-bar" class:on={analysis.rareRunning} class:region={!!selection.region}>
        <span class="status-progress" style="width: {analysis.rareRunning ? analysis.rareProgress * 100 : 0}%"></span>
        <span class="status-label">
          {#if selection.region}
            Bereich {selection.region.w}×{selection.region.h} -
            {#if analysis.rareRunning}läuft {Math.round(analysis.rareProgress * 100)} %{:else}aktuell{/if}
          {:else if analysis.rareRunning}
            Analyse läuft {Math.round(analysis.rareProgress * 100)} %
          {:else if analysis.rareCached && analysis.rareColors.length > 0}
            Aus Cache · automatisch aktualisiert
          {:else if analysis.rareColors.length > 0}
            Aktuell · Slider bewegt sich, Analyse folgt automatisch
          {:else}
            Bewege den Slider, um die Rare-Analyse zu starten
          {/if}
        </span>
      </div>

      {#if analysis.rareColors.length > 0}
        <StackedBar colors={rareDisplay} />
        <div class="between">
          <span class="count">{analysis.rareColors.length} Farben, aufsteigend</span>
          <div class="actions">
            <button
              type="button"
              class="save"
              title="Als eigene Palette speichern"
              onclick={() => void saveAsPalette("analysis-rare", rareDisplay)}
            >
              <Icon name="star" size={11} /> Speichern
            </button>
            <Segmented
              options={formatOptions}
              value={settings.state.copyFormat}
              onchange={onFormatChange}
            />
            <button
              type="button"
              class="alpha-toggle"
              class:on={settings.state.copyWithAlpha}
              title={settings.state.copyWithAlpha ? "Alpha im Format: an" : "Alpha im Format: aus"}
              onclick={() => settings.setCopyWithAlpha(!settings.state.copyWithAlpha)}
            >α</button>
          </div>
        </div>
        <ul class="colors">
          {#each rareDisplay as c, i (i + "-r-" + c.hex)}
            <li>
              <button
                type="button"
                class="color-btn"
                onclick={() => copyColor(c)}
                title="Klick kopiert, Ziehen legt Farbe in die Arbeitspalette"
                style="--sw: {c.hex};"
                draggable="true"
                ondragstart={(e) => onColorDragStart(c, e)}
              >
                <span class="swatch"></span>
                <span class={["vals", { same: fmt(c.rgb, c.alpha) === c.hex }]}>
                  <span class="hex">{c.hex}</span>
                  <span class="fmt">{fmt(c.rgb, c.alpha)}</span>
                </span>
                <span class="pct">{c.percent.toFixed(3)} %</span>
              </button>
            </li>
          {/each}
        </ul>
      {:else if !analysis.rareRunning}
        <div class="hint">
          Analysiert das Bild mit {analysis.rareColorCount} Buckets. Je höher die
          Bucket-Zahl, desto feiner werden Ausreißer-Farben sichtbar.
        </div>
      {/if}
    </div>
  {/if}

  <div class="method-hint">
    Methode: <InfoLink topic="median-cut">median-cut</InfoLink>
    mit <InfoLink topic="quantisierung">Quantisierung</InfoLink>
  </div>

  {#if analysis.error}
    <div class="error">Fehler: {analysis.error}</div>
  {/if}

  {#if flash}
    <div class="flash">
      <Icon name="check" size={12} /> {flash}
    </div>
  {/if}
{/if}

<PromptModal
  open={saveOpen}
  title="Palette speichern"
  label="Name"
  defaultValue={saveDefault}
  confirmLabel="Speichern"
  onConfirm={confirmSave}
  onCancel={() => (saveOpen = false)}
/>

<style>
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    text-align: center;
    color: var(--text-mute);
    padding: 40px 14px;
  }
  .empty p {
    font-size: calc(13px * var(--schrift));
    color: var(--text-dim);
  }
  .empty .sub {
    font-size: calc(11px * var(--schrift));
    max-width: 220px;
    color: var(--text-mute);
  }

  .tabs {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 0;
    border-bottom: 1px solid var(--border-strong);
    margin-bottom: 14px;
  }
  .tab {
    background: transparent;
    color: var(--text-dim);
    border: 0;
    border-bottom: 2px solid transparent;
    padding: 10px 12px;
    font-family: var(--font-button);
    font-size: calc(12px * var(--schrift));
    font-weight: 600;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    cursor: pointer;
    margin-bottom: -1px;
  }
  .tab:hover {
    color: var(--text);
  }
  .tab.active {
    color: var(--text);
    border-bottom-color: var(--accent);
  }

  .tab-panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 14px;
  }

  .zonal-grid {
    display: grid;
    width: 100%;
    aspect-ratio: 1 / 1;
    gap: 1px;
    background: var(--border);
    border: 1px solid var(--border);
    margin-bottom: 8px;
    box-sizing: border-box;
  }
  .zone {
    min-width: 0;
    min-height: 0;
    width: 100%;
    height: 100%;
    border: 0;
    padding: 0;
    cursor: pointer;
    transition: outline-color 0.12s;
    outline: 1px solid transparent;
    outline-offset: -1px;
  }
  .zone:hover {
    outline-color: var(--text);
    z-index: 1;
    position: relative;
  }

  .wp-inline {
    margin: 8px 0;
  }
  .save.active-danger {
    background: var(--err);
    color: #fff;
    border-color: var(--err);
  }
  .color-btn.picker-del:hover {
    background: rgba(248, 113, 113, 0.15);
  }
  .sort-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 0 10px;
    border-bottom: 1px solid var(--border);
    margin-bottom: 10px;
  }
  .sort-label {
    font-family: var(--font-mono);
    font-size: calc(10px * var(--schrift));
    color: var(--text-dim);
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  .control-row {
    display: grid;
    grid-template-columns: 60px 1fr 40px;
    gap: 10px;
    align-items: center;
  }
  .control-row .k {
    font-family: var(--font-mono);
    font-size: calc(11px * var(--schrift));
    color: var(--text-dim);
  }
  .control-row .n {
    font-family: var(--font-mono);
    font-size: calc(11px * var(--schrift));
    color: var(--text);
    text-align: right;
  }
  input[type="range"] {
    width: 100%;
    accent-color: var(--text);
  }

  .status-bar {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border: 1px solid var(--border);
    padding: 8px 12px;
    border-radius: var(--radius-btn);
    font-family: var(--font-mono);
    font-size: calc(11px * var(--schrift));
    color: var(--text-dim);
  }
  .status-bar.on {
    border-color: var(--accent-line);
  }
  .status-bar.region {
    border-color: var(--accent);
    color: var(--text);
    background: var(--accent-soft);
  }
  .status-progress {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    background: var(--accent-soft);
    z-index: 0;
    transition: width 0.15s linear;
  }
  .status-label {
    position: relative;
    z-index: 1;
  }


  .between {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .actions {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }
  .alpha-toggle {
    width: 26px;
    height: 26px;
    display: grid;
    place-items: center;
    background: var(--surface-2);
    border: 1px solid var(--border-strong);
    color: var(--text-dim);
    font-family: var(--font-button);
    font-size: calc(13px * var(--schrift));
    font-weight: 700;
    cursor: pointer;
    border-radius: var(--radius-btn);
    transition: color 0.12s, background 0.12s, border-color 0.12s;
  }
  .alpha-toggle:hover {
    color: var(--text);
    border-color: var(--text-dim);
  }
  .alpha-toggle.on {
    background: var(--accent-soft);
    border-color: var(--accent-line);
    color: var(--text);
  }
  .save {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: var(--surface-2);
    border: 1px solid var(--border-strong);
    color: var(--text-dim);
    font-family: var(--font-button);
    font-size: calc(11px * var(--schrift));
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 3px;
    cursor: pointer;
    transition: color 0.12s, border-color 0.12s;
  }
  .save:hover {
    color: var(--text);
    border-color: var(--text-dim);
  }
  .count {
    font-family: var(--font-mono);
    font-size: calc(10px * var(--schrift));
    color: var(--text-dim);
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  .hint {
    font-family: var(--font-button);
    font-size: calc(13px * var(--schrift));
    color: var(--text-dim);
    padding: 10px 12px;
    background: var(--info-soft);
    border: 1px solid var(--info-line);
    border-radius: 3px;
    line-height: 1.45;
  }

  .error {
    padding: 6px 10px;
    border: 1px solid var(--err);
    color: var(--err);
    font-family: var(--font-mono);
    font-size: calc(11px * var(--schrift));
  }

  .method-hint {
    margin-top: 4px;
    font-family: var(--font-button);
    font-size: calc(11px * var(--schrift));
    color: var(--text-mute);
    font-weight: 500;
  }

  .colors {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-height: calc(100vh - 360px);
    min-height: 200px;
    overflow: auto;
    border: 1px solid var(--border);
  }
  .color-btn {
    width: 100%;
    display: grid;
    grid-template-columns: 28px 1fr auto;
    gap: 10px;
    align-items: center;
    padding: 6px 8px;
    background: var(--surface-2);
    border: 0;
    cursor: pointer;
    color: var(--text);
    font-family: var(--font-sans);
  }
  .color-btn:hover {
    background: var(--surface-3);
  }
  .swatch {
    display: block;
    width: 28px;
    height: 28px;
    background: var(--sw);
    border: 1px solid var(--border-strong);
  }
  .vals {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    text-align: left;
  }
  .vals .hex {
    font-family: var(--font-mono);
    font-size: calc(11px * var(--schrift));
    color: var(--text);
    font-weight: 600;
  }
  .vals .fmt {
    font-family: var(--font-mono);
    font-size: calc(10px * var(--schrift));
    color: var(--text-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pct,
  .rank {
    font-family: var(--font-mono);
    font-size: calc(11px * var(--schrift));
    color: var(--text);
    font-weight: 600;
    text-align: right;
  }
  .rank {
    color: var(--text-dim);
    font-size: calc(10px * var(--schrift));
  }

  .flash {
    position: fixed;
    right: 80px;
    bottom: 50px;
    background: var(--surface);
    border: 1px solid var(--border-strong);
    color: var(--text);
    padding: 6px 12px;
    font-family: var(--font-mono);
    font-size: calc(11px * var(--schrift));
    display: flex;
    align-items: center;
    gap: 6px;
    box-shadow: 0 4px 16px #0008;
    z-index: 20;
  }

  @media (max-width: 900px) and (orientation: portrait) {
    .flash {
      right: 8px;
      bottom: calc(env(safe-area-inset-bottom) + var(--w-rail) + 8px);
    }
  }
  @media (max-width: 960px) and (orientation: landscape) {
    .flash {
      right: calc(env(safe-area-inset-right) + var(--w-rail) + 8px);
      bottom: calc(env(safe-area-inset-bottom) + 8px);
    }
  }
  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .tabs {
      grid-template-columns: repeat(5, auto);
      margin-bottom: 10px;
    }
    .tab {
      padding: 8px 2px;
      font-size: calc(11px * var(--schrift));
      letter-spacing: 0;
    }
    .tab-panel {
      gap: 8px;
    }
    .actions {
      flex-wrap: wrap;
    }
    /* das Werkzeug rollt als Ganzes, keine Liste im Rollfeld */
    .colors {
      max-height: none;
      min-height: 0;
    }
  }

  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .tab {
      /* alle fünf Reiter bleiben auch bei großer Schrift sichtbar */
      font-size: min(calc(12px * var(--schrift)), 13.4px, 3.45vw);
      text-transform: none;
      white-space: nowrap;
    }
    .tabs {
      overflow-x: auto;
      overflow-y: hidden;
      scrollbar-width: none;
    }
    /* nur der Fortschritt, immer gleich hoch */
    .status-bar {
      display: none;
    }
    .status-bar:has(.status-progress) {
      display: block;
      height: 3px;
      padding: 0;
      border: 0;
    }
    .status-bar .status-progress {
      background: var(--accent);
    }
    .status-label {
      display: none;
    }
    /* Zahl und Tasten in der ersten Zeile, Schreibweise in der zweiten */
    .between:has(.alpha-toggle) {
      display: grid;
      grid-template-columns: 1fr auto;
    }
    .between:has(.alpha-toggle) .actions {
      display: contents;
    }
    .between:has(.alpha-toggle) .save {
      grid-area: 1 / 2;
    }
    .between:has(.alpha-toggle) :global(.seg) {
      grid-area: 2 / 1 / 3 / 3;
      justify-self: start;
      max-width: calc(100% - 48px);
    }
    .between .alpha-toggle {
      grid-area: 2 / 1 / 3 / 3;
      justify-self: end;
    }
    .color-btn {
      min-height: 46px;
    }
    .vals .hex,
    .pct {
      font-size: calc(13px * var(--schrift));
    }
    .vals .fmt {
      font-size: calc(12px * var(--schrift));
    }
    .vals.same .fmt {
      display: none;
    }
  }
</style>
