<script lang="ts">
  import Icon from "./ui/Icon.svelte";
  import Segmented from "./ui/Segmented.svelte";
  import InfoLink from "./ui/InfoLink.svelte";
  import versionData from "../../../version.json";
  import { ui } from "../stores/ui.svelte";
  import { settings } from "../stores/settings.svelte";
  import { gallery } from "../stores/gallery.svelte";
  import { clearImages } from "../storage/db";
  import { selection } from "../stores/selection.svelte";
  import type { ThemeMode, AlphaMode } from "../storage/schema";

  type Props = {
    onOpenDonation?: () => void;
  };

  const { onOpenDonation }: Props = $props();

  function thank(): void {
    close();
    onOpenDonation?.();
  }

  let confirmClear = $state<boolean>(false);

  function close(): void {
    ui.closeSettings();
  }

  function onBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) close();
  }

  function onKey(e: KeyboardEvent): void {
    if (e.key === "Escape") close();
  }

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: "dark", label: "Dunkel" },
    { value: "light", label: "Hell" },
    { value: "system", label: "System" },
  ];

  const alphaOptions: { value: AlphaMode; label: string }[] = [
    { value: "ignore", label: "Ignorieren" },
    { value: "factor", label: "Als Faktor" },
    { value: "keep", label: "Mitführen" },
  ];

  async function handleClear(): Promise<void> {
    if (!confirmClear) {
      confirmClear = true;
      setTimeout(() => (confirmClear = false), 3000);
      return;
    }
    await selection.select(null);
    await clearImages();
    gallery.items = [];
    await gallery.refreshUsage();
    confirmClear = false;
  }

  function formatMB(bytes: number): string {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  const usagePercent = $derived(() => {
    const { used, quota } = gallery.usage;
    if (quota === 0) return 0;
    return Math.min(100, (used / quota) * 100);
  });
</script>

<svelte:window onkeydown={onKey} />

{#if ui.settingsOpen}
  <div class="backdrop" onclick={onBackdrop} role="presentation">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div class="head">
        <h2 id="settings-title">Einstellungen</h2>
        <button type="button" class="close" onclick={close} title="Schließen">
          <Icon name="x" size={16} />
        </button>
      </div>
      <div class="body">
        <section>
          <h3>Darstellung</h3>
          <div class="row">
            <div class="label">
              <div class="name">Theme</div>
              <div class="hint">Helligkeit der Oberfläche</div>
            </div>
            <Segmented
              options={themeOptions}
              value={settings.state.theme}
              onchange={(v) => settings.setTheme(v)}
            />
          </div>
          <div class="row">
            <div class="label">
              <div class="name">Schriftgröße</div>
              <div class="hint">{Math.round(settings.state.fontScale * 100)} %</div>
            </div>
            <div class="pair">
              <button type="button" class="btn" title="Kleiner" disabled={!settings.canScale(-1)} onclick={() => settings.scaleFont(-1)}>A-</button>
              <button type="button" class="btn" title="Größer" disabled={!settings.canScale(1)} onclick={() => settings.scaleFont(1)}>A+</button>
            </div>
          </div>
        </section>

        <section>
          <h3>Analyse</h3>
          <div class="row">
            <div class="label">
              <div class="name">Transparenz</div>
              <div class="hint">
                Wie werden <InfoLink topic="alpha">Alpha-Werte</InfoLink> im
                Bild behandelt?
              </div>
            </div>
            <Segmented
              options={alphaOptions}
              value={settings.state.alpha}
              onchange={(v) => settings.update({ alpha: v })}
            />
          </div>
          <div class="row">
            <div class="label">
              <div class="name">
                <InfoLink topic="downscale">Downscale</InfoLink>-Grenze
              </div>
              <div class="hint">Max. Kantenlänge vor der Analyse (Pixel)</div>
            </div>
            <input
              type="number"
              min="256"
              max="4096"
              step="64"
              value={settings.state.downscaleTo}
              onchange={(e) => {
                const input = e.currentTarget as HTMLInputElement;
                const edge = Number(input.value) || settings.state.downscaleTo;
                const downscaleTo = Math.max(256, Math.min(4096, Math.round(edge)));
                input.value = String(downscaleTo);
                settings.update({ downscaleTo });
              }}
            />
          </div>
          <div class="row">
            <div class="label">
              <div class="name">Standard-Farbanzahl</div>
              <div class="hint">Voreinstellung beim Öffnen eines Bildes</div>
            </div>
            <input
              type="number"
              min="2"
              max="256"
              step="1"
              value={settings.state.defaultColorCount}
              oninput={(e) =>
                settings.update({
                  defaultColorCount: Number((e.currentTarget as HTMLInputElement).value),
                })}
            />
          </div>
        </section>

        <section>
          <h3>Viewer & Hintergründe</h3>
          <div class="row">
            <div class="label">
              <div class="name">Bild als &lt;img&gt;</div>
              <div class="hint">
                Statt Canvas ein natives img-Element zur Anzeige. Kann
                Render-Artefakte in Brave/Chromium reduzieren.
              </div>
            </div>
            <input
              class="checkbox"
              type="checkbox"
              checked={settings.state.viewerAsImage}
              onchange={(e) =>
                settings.update({
                  viewerAsImage: (e.currentTarget as HTMLInputElement).checked,
                })}
            />
          </div>
          <div class="row">
            <div class="label">
              <div class="name">Transparenz-Schachbrett</div>
              <div class="hint">
                Schachbrett-Muster hinter dem Bild zum Erkennen von Transparenz.
                Bei Darstellungsproblemen abschalten.
              </div>
            </div>
            <input
              class="checkbox"
              type="checkbox"
              checked={settings.state.viewerCheckerboard}
              onchange={(e) =>
                settings.update({
                  viewerCheckerboard: (e.currentTarget as HTMLInputElement).checked,
                })}
            />
          </div>
          <div class="row">
            <div class="label">
              <div class="name">Punkte-Raster in Drop-Fläche</div>
              <div class="hint">
                Dezentes Punkt-Raster als Hintergrund der Ablage-Fläche.
              </div>
            </div>
            <input
              class="checkbox"
              type="checkbox"
              checked={settings.state.dropGrid}
              onchange={(e) =>
                settings.update({
                  dropGrid: (e.currentTarget as HTMLInputElement).checked,
                })}
            />
          </div>
        </section>

        <section>
          <h3>Speicher</h3>
          <div class="usage">
            <div class="usage-head">
              <span>{formatMB(gallery.usage.used)} verwendet</span>
              <span class="mute">von {formatMB(gallery.usage.quota)}</span>
            </div>
            <div class="usage-bar">
              <div class="usage-fill" style="width: {usagePercent()}%;"></div>
            </div>
          </div>
          <div class="row">
            <div class="label">
              <div class="name">Alle Bilder löschen</div>
              <div class="hint">
                Löscht Bilder und gecachte Analysen aus der
                <InfoLink topic="indexeddb">IndexedDB</InfoLink>
              </div>
            </div>
            <button
              type="button"
              class="btn danger"
              onclick={handleClear}
            >
              {#if confirmClear}Wirklich löschen?{:else}Alle löschen{/if}
            </button>
          </div>
        </section>

        <!-- am Rechner steht das in Kopf und Fuß -->
        <section class="about">
          <h3>PaläddyFix {versionData.version}</h3>
          <div class="row">
            <button type="button" class="btn" onclick={thank}>
              <span class="heart"><Icon name="heart" size={14} /></span> Danke sagen
            </button>
            <seiten-teilen></seiten-teilen>
          </div>
          <seiten-fuss></seiten-fuss>
        </section>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.6);
    display: grid;
    place-items: center;
    z-index: 100;
    backdrop-filter: blur(2px);
  }
  .modal {
    background: var(--surface);
    border: 1px solid var(--border-strong);
    width: 620px;
    max-width: calc(100vw - 40px);
    max-height: calc(100vh - 80px);
    display: grid;
    grid-template-rows: auto 1fr;
    box-shadow: 0 24px 64px #000a;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 18px;
    border-bottom: 1px solid var(--border);
  }
  .head h2 {
    font-family: var(--font-button);
    font-size: calc(16px * var(--schrift));
    font-weight: 600;
    color: var(--text);
    letter-spacing: 0.3px;
  }
  .close {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    background: transparent;
    border: 1px solid transparent;
    color: var(--text-dim);
    cursor: pointer;
    border-radius: var(--radius-btn);
  }
  .close:hover {
    color: var(--text);
    background: var(--surface-2);
  }
  .body {
    padding: 18px;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  section h3 {
    font-size: calc(10px * var(--schrift));
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: var(--text-mute);
    font-weight: 600;
    padding-bottom: 6px;
    margin-bottom: 8px;
    border-bottom: 1px solid var(--border);
  }
  .row {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 18px;
    align-items: center;
    padding: 8px 0;
    border-top: 1px solid var(--border);
  }
  .row:first-of-type {
    border-top: 0;
  }
  .label .name {
    font-size: calc(13px * var(--schrift));
    color: var(--text);
    margin-bottom: 2px;
  }
  .label .hint {
    font-family: var(--font-button);
    font-size: calc(12px * var(--schrift));
    color: var(--text-dim);
  }
  input[type="number"] {
    background: var(--bg);
    border: 1px solid var(--border-strong);
    color: var(--text);
    padding: 6px 10px;
    font-family: var(--font-mono);
    font-size: calc(12px * var(--schrift));
    border-radius: 3px;
    width: 96px;
    text-align: right;
    outline: none;
  }
  input[type="number"]:focus {
    border-color: var(--accent-line);
  }
  .usage {
    padding: 8px 0;
  }
  .usage-head {
    display: flex;
    justify-content: space-between;
    font-family: var(--font-mono);
    font-size: calc(11px * var(--schrift));
    color: var(--text);
    margin-bottom: 6px;
  }
  .usage-head .mute {
    color: var(--text-dim);
  }
  .usage-bar {
    height: 6px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    overflow: hidden;
  }
  .usage-fill {
    height: 100%;
    background: var(--text);
  }
  .btn {
    background: var(--surface-2);
    border: 1px solid var(--border-strong);
    color: var(--text);
    padding: 8px 14px;
    font-size: calc(12px * var(--schrift));
    border-radius: var(--radius-btn);
    cursor: pointer;
  }
  .btn.danger {
    color: var(--err);
    border-color: var(--err);
  }
  .btn.danger:hover {
    background: var(--err);
    color: #fff;
  }

  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .modal {
      max-width: calc(100vw - 16px);
      max-height: calc(100dvh - 16px);
    }
    .body {
      padding: 12px;
    }
    /* Name über breiten Schaltern, Zahl und Haken daneben */
    .row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
    }
    .label {
      flex: 1 1 190px;
    }
  }

  .pair {
    display: flex;
    gap: 6px;
  }
  .btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .heart {
    color: #ef4444;
    margin-right: 4px;
  }
  .about {
    display: none;
  }
  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .about {
      display: block;
    }
    .about .row {
      justify-content: space-between;
    }
    .about seiten-teilen,
    .about seiten-fuss {
      --seite-taste: 44px;
      font-size: 16px;
    }
    .backdrop {
      padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    }
    .modal {
      max-height: calc(100dvh - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
    }
  }
</style>
