<script lang="ts">
  import Icon from "./ui/Icon.svelte";
  import type { IconName } from "./ui/Icon.svelte";
  import { ui } from "../stores/ui.svelte";
  import type { ToolKey } from "../stores/ui.svelte";

  type RailItem = {
    key: ToolKey;
    name: IconName;
    title: string;
    label: string;
  };

  const top: RailItem[] = [
    { key: "analysis", name: "droplet", label: "Analyse", title: "Farbanalyse" },
    { key: "palette", name: "compare", label: "Abgleich", title: "Paletten-Matcher" },
    { key: "snap", name: "magic", label: "Snap", title: "Snap-to-Palette" },
    { key: "contrast", name: "contrast", label: "Kontrast", title: "WCAG-Kontrast" },
    { key: "export", name: "download", label: "Export", title: "Export" },
  ];
</script>

<aside class="rail right">
  <div class="group">
    {#each top as item (item.key)}
      {@const open = ui.activeTool === item.key && ui.panelOpen}
      <button
        class="rail-btn"
        class:active={open}
        title={open ? `${item.title} schließen` : item.title}
        type="button"
        onclick={() => (open ? ui.closeTool() : ui.setTool(item.key))}
      >
        <Icon name={item.name} size={18} />
        <span class="label">{item.label}</span>
      </button>
    {/each}
  </div>
  <div class="group"></div>
</aside>

<style>
  .rail {
    background: var(--surface);
    border-left: 1px solid var(--border);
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
    right: 0;
    top: 8px;
    bottom: 8px;
    width: 2px;
    background: var(--accent);
  }

  @media (max-width: 900px) and (orientation: portrait) {
    .rail {
      flex-direction: row;
      padding: 0 8px;
      border-left: 0;
      border-top: 1px solid var(--border);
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

  /* Hochkant füllen die fünf Werkzeuge die Leiste */
  @media (max-width: 900px) and (orientation: portrait) {
    .group:first-child {
      flex: 1;
      justify-content: space-around;
    }
    .group:empty {
      display: none;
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
</style>
