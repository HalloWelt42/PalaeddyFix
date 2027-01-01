<script lang="ts">
  import { onMount, untrack } from "svelte";
  import Header from "./Header.svelte";
  import Footer from "./Footer.svelte";
  import RailLeft from "./RailLeft.svelte";
  import RailRight from "./RailRight.svelte";
  import Main from "./Main.svelte";
  import Panel from "./Panel.svelte";
  import SettingsModal from "./SettingsModal.svelte";
  import InfoPanel from "./InfoPanel.svelte";
  import DonationOverlay from "./DonationOverlay.svelte";
  import { gallery } from "../stores/gallery.svelte";
  import { settings } from "../stores/settings.svelte";
  import { info } from "../stores/info.svelte";
  import { ui } from "../stores/ui.svelte";
  import { analysis } from "../stores/analysis.svelte";
  import { palettes } from "../stores/palettes.svelte";
  import { installClipboardListener } from "../import/clipboard";
  import { ingestFiles } from "../import/fileIntake";
  import { selection } from "../stores/selection.svelte";
  import { listTopics } from "../info/topics";
  import { prewarmWikipediaCache } from "../info/wikipedia";

  let globalFileInput = $state<HTMLInputElement | null>(null);
  let donationOpen = $state<boolean>(false);

  function openPicker(): void {
    globalFileInput?.click();
  }

  async function onGlobalInputChange(e: Event): Promise<void> {
    const input = e.currentTarget as HTMLInputElement;
    if (input.files) {
      const images = await ingestFiles(Array.from(input.files));
      if (images.length > 0) {
        await gallery.addMany(images);
        await selection.select(images[0].id);
        ui.setLeft("gallery");
      }
      input.value = "";
    }
  }

  function onKey(e: KeyboardEvent): void {
    const tgt = e.target as HTMLElement | null;
    const inField =
      tgt && (tgt.tagName === "INPUT" || tgt.tagName === "TEXTAREA" || tgt.isContentEditable);

    const meta = e.metaKey || e.ctrlKey;

    if (meta && (e.key === "o" || e.key === "O")) {
      e.preventDefault();
      openPicker();
      return;
    }

    if (e.key === "Escape" && !inField) {
      if (ui.settingsOpen) {
        ui.closeSettings();
        return;
      }
      if (info.open) {
        info.close();
        return;
      }
      if (ui.activeLeft === "info") {
        ui.setLeft(null);
        return;
      }
      if (selection.id) {
        void selection.select(null);
      }
    }
  }

  // Am Telefon gehört der erste Bildschirm dem Öffnen; die Analyse kommt mit dem ersten Bild
  const COMPACT =
    "(max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape)";
  let panelWaits = false;

  $effect(() => {
    const id = selection.id;
    untrack(() => {
      if (id && panelWaits) {
        panelWaits = false;
        ui.setTool("analysis");
      } else if (!id && matchMedia(COMPACT).matches && ui.panelOpen && ui.activeTool === "analysis") {
        panelWaits = true;
        ui.closeTool();
      }
    });
  });

  let analysisRun = 0;
  let countedImage: string | null = null;

  $effect(() => {
    const id = selection.id;
    const region = selection.region;
    // beides ändert das Ergebnis, also neu rechnen
    void settings.state.alpha;
    void settings.state.downscaleTo;
    untrack(() => {
      const run = ++analysisRun;
      const outdated = (): boolean => run !== analysisRun;
      // die Voreinstellung gilt beim Öffnen, danach zählt der Regler
      if (id !== countedImage) {
        countedImage = id;
        analysis.setColorCount(settings.state.defaultColorCount);
      }
      if (!id) {
        analysis.clear();
        return;
      }
      void (async () => {
        if (region) {
          await analysis.analyze(id, region);
          if (outdated()) return;
          await analysis.analyzeRare(id, region);
          return;
        }
        const hadFreq = await analysis.loadCached(id);
        if (outdated()) return;
        if (!hadFreq) {
          await analysis.analyze(id);
          if (outdated()) return;
        }
        const hadRare = await analysis.loadRareCached(id);
        if (outdated()) return;
        if (!hadRare) {
          await analysis.analyzeRare(id);
        }
      })();
    });
  });

  onMount(() => {
    settings.init();
    info.init();
    void gallery.init();
    void palettes.init();

    const wikiUrls = listTopics()
      .map((t) => t.wikipedia)
      .filter((u): u is string => typeof u === "string" && u.length > 0);
    void prewarmWikipediaCache(wikiUrls, (done, total) => {
      info.setPrewarmProgress(done, total);
    });

    const removeClipboard = installClipboardListener(async (files) => {
      const images = await ingestFiles(files);
      if (images.length > 0) {
        await gallery.addMany(images);
        await selection.select(images[0].id);
        ui.setLeft("gallery");
      }
    });

    return () => {
      removeClipboard();
    };
  });
</script>

<svelte:window onkeydown={onKey} />

<div class="app">
  <Header onOpenDonation={() => (donationOpen = true)} />
  <div class="content" class:panel-closed={!ui.panelOpen} class:has-image={!!selection.id}>
    <RailLeft />
    <Main />
    {#if ui.panelOpen}
      <Panel />
    {/if}
    <RailRight />
  </div>
  <Footer />
  <SettingsModal onOpenDonation={() => (donationOpen = true)} />
  <InfoPanel />
  <DonationOverlay open={donationOpen} onClose={() => (donationOpen = false)} />

  <input
    bind:this={globalFileInput}
    type="file"
    accept="image/*"
    multiple
    style="display: none;"
    onchange={onGlobalInputChange}
  />
</div>

<style>
  .app {
    height: 100vh;
    height: 100dvh;
    /* frei von Kameraaussparung und Home-Balken, die Fläche dahinter trägt die Farbe der Leisten */
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    background: var(--surface);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: var(--h-header) 1fr var(--h-footer);
    overflow: hidden;
  }
  .content {
    display: grid;
    grid-template-columns:
      var(--w-rail)
      calc((100% - 2 * var(--w-rail)) * 0.618)
      calc((100% - 2 * var(--w-rail)) * 0.382)
      var(--w-rail);
    min-height: 0;
  }
  .content.panel-closed {
    grid-template-columns:
      var(--w-rail)
      1fr
      var(--w-rail);
  }

  /* Hochkant: Ansichten, Bild, Werkzeug und Werkzeugwahl untereinander */
  @media (max-width: 900px) and (orientation: portrait) {
    .content,
    .content.panel-closed {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: var(--w-rail) minmax(0, 1fr) fit-content(50%) var(--w-rail);
    }
    /* mit Bild feste Höhe, damit es beim Wechsel der Reiter nicht springt */
    .content.has-image {
      grid-template-rows: var(--w-rail) minmax(0, 1fr) 50% var(--w-rail);
    }
    .content.panel-closed {
      grid-template-rows: var(--w-rail) minmax(0, 1fr) var(--w-rail);
    }
  }
  @media (max-width: 960px) and (orientation: landscape) {
    .content {
      grid-template-columns: var(--w-rail) minmax(0, 1fr) minmax(0, 1fr) var(--w-rail);
    }
    .content.panel-closed {
      grid-template-columns: var(--w-rail) minmax(0, 1fr) var(--w-rail);
    }
  }
</style>
