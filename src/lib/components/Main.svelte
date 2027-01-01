<script lang="ts">
  import Icon from "./ui/Icon.svelte";
  import Gallery from "./Gallery.svelte";
  import Viewer from "./Viewer.svelte";
  import PaletteGallery from "./PaletteGallery.svelte";
  import ContrastMatrixBig from "./ContrastMatrixBig.svelte";
  import AppWelcome from "./AppWelcome.svelte";
  import InfoLexicon from "./InfoLexicon.svelte";
  import { dropzone } from "../import/dropzone";
  import { ingestFiles } from "../import/fileIntake";
  import { gallery } from "../stores/gallery.svelte";
  import { selection } from "../stores/selection.svelte";
  import { ui } from "../stores/ui.svelte";
  import { settings } from "../stores/settings.svelte";

  let fileInput = $state<HTMLInputElement | null>(null);
  let importing = $state<boolean>(false);
  /** Ohne Maus wird ausgewählt, nicht abgelegt */
  const touch = matchMedia("(hover: none)").matches;
  let query = $state<string>("");

  const visibleItems = $derived(
    query.trim() === ""
      ? gallery.items
      : gallery.items.filter((i) =>
          i.name.toLowerCase().includes(query.toLowerCase()),
        ),
  );

  async function handleFiles(files: File[]): Promise<void> {
    importing = true;
    try {
      const images = await ingestFiles(files);
      if (images.length > 0) {
        await gallery.addMany(images);
        await selection.select(images[0].id);
        ui.setLeft("gallery");
      }
    } finally {
      importing = false;
    }
  }

  function openPicker(): void {
    fileInput?.click();
  }

  async function onInputChange(e: Event): Promise<void> {
    const input = e.currentTarget as HTMLInputElement;
    if (input.files) {
      await handleFiles(Array.from(input.files));
      input.value = "";
    }
  }
</script>

<main class="main" use:dropzone={{ onFiles: handleFiles }}>
  {#if ui.activeLeft === "drop"}
    <div class="drop-wrap">
      <div class="drop" class:importing class:no-grid={!settings.state.dropGrid}>
        <div class="inner">
          <div class="glyph">
            <Icon name="upload" size={36} />
          </div>
          <h2>{touch ? "Bild öffnen" : "Bilder hier ablegen"}</h2>
          <div class="sub">Screenshots, PNG, JPG, WEBP, GIF, BMP - lokal, ohne Upload.</div>
          <button class="btn btn-primary" type="button" onclick={openPicker}>
            {touch ? "Bilder auswählen" : "Dateien auswählen"}
          </button>
          <div class="hints">
            <span><kbd>⌘</kbd><kbd>V</kbd> Einfügen</span>
            <span><kbd>⌘</kbd><kbd>O</kbd> Datei öffnen</span>
            <span><kbd>⇧</kbd><kbd>⌘</kbd><kbd>4</kbd> Screenshot</span>
          </div>
          {#if gallery.items.length > 0}
            <div class="hint-gallery">
              {gallery.items.length} Bild{gallery.items.length === 1 ? "" : "er"} in der Galerie - <button type="button" class="link" onclick={() => ui.setLeft("gallery")}>jetzt öffnen</button>
            </div>
          {/if}
        </div>
      </div>
    </div>
  {:else if ui.activeLeft === "palettes"}
    <PaletteGallery />
  {:else if ui.activeLeft === "contrast"}
    <ContrastMatrixBig />
  {:else if ui.activeLeft === "info"}
    <InfoLexicon />
  {:else if ui.activeLeft === null}
    <AppWelcome onOpenPicker={openPicker} />
  {:else if selection.id}
    <Viewer />
  {:else}
    <div class="toolbar">
      <div class="group">
        <span class="title">
          <b>Galerie</b> /
          {#if gallery.items.length === 0}Leer{:else}{gallery.items.length} {gallery.items.length === 1 ? "Bild" : "Bilder"}{/if}
        </span>
      </div>
      <div class="group">
        <div class="search">
          <Icon name="search" size={12} />
          <input type="text" placeholder="Suchen ..." bind:value={query} />
        </div>
        <button class="btn btn-icon" onclick={() => ui.setLeft("drop")} title="Bild öffnen" type="button">
          <Icon name="plus" size={14} />
        </button>
      </div>
    </div>

    <div class="body">
      {#if gallery.items.length === 0}
        <div class="gallery-empty">
          <Icon name="images" size={48} />
          <h3>Noch keine Bilder in der Galerie</h3>
          <p>
            Lege hier Screenshots oder Bilder ab, füge per <kbd>⌘</kbd><kbd>V</kbd>
            aus der Zwischenablage ein, oder
            <button type="button" class="link" onclick={() => ui.setLeft("drop")}>öffne die Ablage-Fläche</button>.
          </p>
        </div>
      {:else if visibleItems.length === 0}
        <div class="empty">
          <p>Keine Treffer für "{query}".</p>
        </div>
      {:else}
        <Gallery items={visibleItems} />
      {/if}
    </div>
  {/if}

  <input
    bind:this={fileInput}
    type="file"
    accept="image/*"
    multiple
    style="display: none;"
    onchange={onInputChange}
  />
</main>

<style>
  .main {
    background: var(--bg);
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    position: relative;
  }
  .main:global(.is-drag-hover)::after {
    content: "";
    position: absolute;
    inset: 6px;
    border: 2px dashed var(--accent);
    pointer-events: none;
    z-index: 10;
  }

  .toolbar {
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
    gap: 8px;
    flex-shrink: 0;
  }
  .group {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .title {
    font-size: calc(12px * var(--schrift));
    color: var(--text-dim);
    letter-spacing: 1px;
    text-transform: uppercase;
    font-weight: 500;
  }
  .title :global(b) {
    color: var(--text);
  }
  .search {
    position: relative;
    display: inline-flex;
    align-items: center;
  }
  .search :global(.ic) {
    position: absolute;
    left: 9px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--text-mute);
    pointer-events: none;
  }
  .search input {
    background: var(--surface-2);
    border: 1px solid var(--border-strong);
    color: var(--text);
    padding: 6px 10px 6px 30px;
    font-family: var(--font-sans);
    font-size: calc(12px * var(--schrift));
    border-radius: 3px;
    width: 220px;
    outline: none;
    transition: border-color 0.12s, background 0.12s;
  }
  .search input::placeholder {
    color: var(--text-mute);
  }
  .search input:focus {
    border-color: var(--accent-line);
    background: var(--surface);
  }
  .search input:focus + :global(.ic),
  .search:focus-within :global(.ic) {
    color: var(--text);
  }

  .body {
    flex: 1;
    overflow: auto;
    position: relative;
  }

  .drop-wrap {
    flex: 1;
    position: relative;
  }
  .drop {
    position: absolute;
    inset: 20px;
    border: 2px dashed var(--border-strong);
    display: grid;
    place-items: center;
    text-align: center;
    color: var(--text-dim);
    background-color: var(--bg);
    background-image: radial-gradient(var(--surface) 1.3px, transparent 1.6px);
    background-size: 24px 24px;
    background-position: 0 0;
    transition: border-color 0.15s, color 0.15s;
  }
  .drop.no-grid {
    background-image: none;
  }
  .drop.importing {
    opacity: 0.6;
    pointer-events: none;
  }

  .inner {
    max-width: 520px;
  }
  .glyph {
    width: 80px;
    height: 80px;
    margin: 0 auto 20px;
    display: grid;
    place-items: center;
    border: 2px solid currentColor;
    border-radius: 50%;
  }
  h2 {
    font-size: calc(20px * var(--schrift));
    font-weight: 600;
    color: var(--text);
    letter-spacing: 0.5px;
    margin-bottom: 8px;
  }
  .sub {
    font-size: calc(13px * var(--schrift));
    color: var(--text-dim);
    margin-bottom: 20px;
  }
  .hints {
    display: flex;
    justify-content: center;
    gap: 24px;
    font-size: calc(11px * var(--schrift));
    font-family: var(--font-mono);
    color: var(--text-mute);
    letter-spacing: 0.5px;
    margin-top: 24px;
  }
  kbd {
    background: var(--surface-2);
    border: 1px solid var(--border-strong);
    padding: 2px 6px;
    border-radius: 3px;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: calc(10px * var(--schrift));
    margin-right: 4px;
  }
  .hint-gallery {
    margin-top: 20px;
    font-size: calc(12px * var(--schrift));
    font-family: var(--font-button);
    color: var(--text-dim);
  }
  .link {
    background: none;
    border: none;
    color: var(--accent);
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
    font: inherit;
  }
  .link:hover {
    color: var(--text);
  }

  .empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--text-mute);
    font-family: var(--font-mono);
    font-size: calc(12px * var(--schrift));
  }

  .gallery-empty {
    max-width: 520px;
    margin: 60px auto;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    color: var(--text-dim);
  }
  .gallery-empty :global(.ic) {
    color: var(--text-mute);
  }
  .gallery-empty h3 {
    font-family: var(--font-button);
    font-size: calc(18px * var(--schrift));
    font-weight: 600;
    color: var(--text);
  }
  .gallery-empty p {
    font-family: var(--font-button);
    font-size: calc(14px * var(--schrift));
    line-height: 1.55;
    color: var(--text-dim);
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
  .btn-primary {
    background: var(--text);
    color: var(--bg);
    border-color: var(--text);
    font-weight: 600;
  }
  .btn-primary:hover {
    opacity: 0.9;
  }
  .btn-icon {
    width: 30px;
    height: 30px;
    padding: 0;
    display: grid;
    place-items: center;
    background: transparent;
    border-color: transparent;
    color: var(--text-dim);
  }
  .btn-icon:hover {
    color: var(--text);
    background: var(--surface-2);
  }

  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .drop {
      inset: 10px;
      padding: 8px;
    }
    .glyph {
      width: 64px;
      height: 64px;
      margin-bottom: 12px;
    }
    /* Tastenkürzel gibt es am Telefon nicht */
    .hints {
      display: none;
    }
    .toolbar {
      padding: 0 8px;
    }
    .title {
      white-space: nowrap;
      letter-spacing: 0;
    }
    .group:last-child {
      flex: 0 1 220px;
      min-width: 0;
    }
    .search {
      flex: 1;
      min-width: 0;
    }
    .search input {
      width: 100%;
      min-width: 0;
    }
    .gallery-empty {
      margin: 24px auto;
      padding: 0 16px;
    }
  }

  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .toolbar {
      height: 48px;
    }
  }
</style>
