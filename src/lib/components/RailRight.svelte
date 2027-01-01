<script lang="ts">
  import Icon from "./ui/Icon.svelte";
  import type { IconName } from "./ui/Icon.svelte";
  import { ui } from "../stores/ui.svelte";
  import type { ToolKey } from "../stores/ui.svelte";

  type RailItem = {
    key: ToolKey;
    name: IconName;
    title: string;
  };

  const top: RailItem[] = [
    { key: "analysis", name: "droplet", title: "Farbanalyse" },
    { key: "palette", name: "palette", title: "Paletten-Matcher" },
    { key: "snap", name: "magic", title: "Snap-to-Palette" },
    { key: "contrast", name: "contrast", title: "WCAG-Kontrast" },
    { key: "export", name: "download", title: "Export" },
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
</style>
