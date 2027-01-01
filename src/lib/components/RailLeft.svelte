<script lang="ts">
  import Icon from "./ui/Icon.svelte";
  import type { IconName } from "./ui/Icon.svelte";
  import { gallery } from "../stores/gallery.svelte";
  import { ui } from "../stores/ui.svelte";
  import type { LeftTab } from "../stores/ui.svelte";

  type RailItem = {
    key: LeftTab;
    name: IconName;
    title: string;
    label: string;
    badge?: () => string | undefined;
  };

  const top: RailItem[] = [
    { key: "drop", name: "upload", label: "Öffnen", title: "Bild öffnen / ablegen" },
    { key: "gallery", name: "images", label: "Galerie", title: "Galerie", badge: () => String(gallery.items.length) },
    { key: "palettes", name: "palette", label: "Paletten", title: "Paletten" },
    { key: "contrast", name: "matrix", label: "Matrix", title: "Kontrastmatrix" },
  ];
</script>

<aside class="rail left">
  <div class="group">
    {#each top as item (item.key)}
      {@const open = ui.activeLeft === item.key}
      <button
        class="rail-btn"
        class:active={open}
        title={open ? `${item.title} schließen` : item.title}
        type="button"
        onclick={() => ui.toggleLeft(item.key)}
      >
        <Icon name={item.name} size={18} />
        <span class="label">{item.label}</span>
        {#if item.badge && item.badge() && Number(item.badge()) > 0}<span class="badge">{item.badge()}</span>{/if}
      </button>
    {/each}
  </div>
  <div class="group">
    <button
      class="rail-btn info-btn"
      class:active={ui.activeLeft === "info"}
      title={ui.activeLeft === "info" ? "Info-Lexikon schließen" : "Info-Lexikon öffnen"}
      type="button"
      onclick={() => ui.toggleLeft("info")}
    >
      <Icon name="info" size={18} />
      <span class="label">Lexikon</span>
    </button>
    <button
      class="rail-btn"
      title="Einstellungen"
      type="button"
      onclick={() => ui.openSettings()}
    >
      <Icon name="settings" size={18} />
      <span class="label">Optionen</span>
    </button>
  </div>
</aside>

<style>
  .rail {
    background: var(--surface);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 8px 0;
  }
  .group {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .rail-btn {
    width: 40px;
    height: 40px;
    border: 0;
    background: transparent;
    color: var(--text-dim);
    cursor: pointer;
    display: grid;
    place-items: center;
    position: relative;
    border-radius: var(--radius-btn);
  }
  .rail-btn:hover {
    color: var(--text);
    background: var(--surface-2);
  }
  .rail-btn.active {
    color: var(--text);
    background: var(--accent-soft);
  }
  .rail-btn.active::after {
    content: "";
    position: absolute;
    left: 0;
    top: 8px;
    bottom: 8px;
    width: 2px;
    background: var(--accent);
  }
  .badge {
    position: absolute;
    top: 4px;
    right: 4px;
    background: var(--text);
    color: var(--bg);
    font-family: var(--font-mono);
    font-size: calc(9px * var(--schrift));
    font-weight: 700;
    padding: 1px 4px;
    min-width: 14px;
    text-align: center;
    line-height: 1.2;
  }
  .info-btn {
    color: var(--info);
  }
  .info-btn:hover {
    color: var(--info);
    background: var(--info-soft);
  }
  .info-btn.active {
    color: var(--info);
    background: var(--info-soft);
  }
  .info-btn.active::after {
    background: var(--info);
  }

  @media (max-width: 900px) and (orientation: portrait) {
    .rail {
      flex-direction: row;
      padding: 0 8px;
      border-right: 0;
      border-bottom: 1px solid var(--border);
    }
    .group {
      flex-direction: row;
      gap: 4px;
    }
    .rail-btn {
      width: 44px;
    }
    .rail-btn.active::after {
      inset: auto 8px 0;
      width: auto;
      height: 2px;
    }
  }
  @media (max-width: 960px) and (orientation: landscape) {
    .rail {
      padding: 4px 0;
    }
    .rail-btn {
      width: 38px;
      height: 38px;
    }
  }

  .label {
    display: none;
  }
  /* Telefon: jede Taste mit Namen, die Leiste ganz ausgefüllt */
  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .rail {
      padding: 0;
      align-items: stretch;
      justify-content: stretch;
    }
    .group {
      flex: var(--anteil, 1);
      align-items: stretch;
      justify-content: stretch;
      gap: 0;
      min-width: 0;
      min-height: 0;
    }
    .group:empty {
      display: none;
    }
    .rail-btn {
      flex: 1;
      width: auto;
      height: auto;
      min-width: 0;
      min-height: 0;
      align-content: center;
      gap: 4px;
      border-radius: 0;
      color: var(--text-dim);
    }
    .rail-btn.active {
      color: var(--accent);
      background: var(--accent-soft);
    }
    .rail-btn.active::after {
      display: none;
    }
    .label {
      display: block;
      font-family: var(--font-sans);
      font-size: min(calc(11px * var(--schrift)), 13px);
      line-height: 1;
      letter-spacing: 0;
    }
  }

  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .group:first-child {
      --anteil: 4;
    }
    .group:last-child {
      --anteil: 2;
    }
    .badge {
      top: 4px;
      right: calc(50% - 22px);
    }
  }
</style>
