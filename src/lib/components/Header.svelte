<script lang="ts">
  import Icon from "./ui/Icon.svelte";
  import { settings } from "../stores/settings.svelte";
  import type { ThemeMode } from "../storage/schema";

  type Props = {
    onOpenDonation?: () => void;
  };

  const { onOpenDonation }: Props = $props();

  const brand = "PaläddyFix";
  const brandChars: string[] = Array.from(brand);

  const brandColors: string[] = [
    "oklch(0.62 0.26 29)",
    "oklch(0.78 0.2 65)",
    "oklch(0.88 0.2 100)",
    "oklch(0.62 0.26 137)",
    "oklch(0.62 0.26 191)",
    "oklch(0.62 0.26 245)",
    "oklch(0.42 0.22 265)",
    "oklch(0.62 0.26 295)",
    "oklch(0.62 0.26 325)",
    "oklch(0.62 0.26 353)",
  ];

  const themes: { value: ThemeMode; title: string; icon: "sun" | "moon" | "desktop" }[] = [
    { value: "light", title: "Heller Modus", icon: "sun" },
    { value: "dark", title: "Dunkler Modus", icon: "moon" },
    { value: "system", title: "Systemeinstellung", icon: "desktop" },
  ];

  const activeTheme = $derived(themes.find((t) => t.value === settings.state.theme) ?? themes[2]);
</script>

<header class="header">
  <div class="logo">
    <span class="logo-mark">
      <img src="{import.meta.env.BASE_URL}logo.svg" alt="" width="32" height="32" />
    </span>
    <div class="logo-name" aria-label={brand}>
      {#each brandChars as ch, i (i)}
        <span style="color: {brandColors[i] ?? 'var(--text)'};">{ch}</span>
      {/each}
    </div>
    <button
      type="button"
      class="love-btn"
      title="Danke sagen"
      onclick={() => onOpenDonation?.()}
    >
      <i class="fa-solid fa-heart" aria-hidden="true"></i>
    </button>
  </div>

  <div class="header-right">
    <div class="theme-group" role="group" aria-label="Theme">
      {#each themes as t (t.value)}
        <button
          type="button"
          class="theme-btn"
          class:active={settings.state.theme === t.value}
          title={t.title}
          onclick={() => settings.setTheme(t.value)}
        >
          <Icon name={t.icon} size={14} />
        </button>
      {/each}
    </div>
    <span class="sep"></span>
    <!-- Baustein des Appkerns, der Ablauf für GitHub Pages legt ihn dazu -->
    <seiten-teilen></seiten-teilen>
  </div>

  <!-- Telefon: Schriftgrad und Darstellung, Teilen und Dank stehen dort in den Einstellungen -->
  <div class="compact">
    <button type="button" title="Schrift kleiner" disabled={!settings.canScale(-1)} onclick={() => settings.scaleFont(-1)}>A-</button>
    <button type="button" title="Schrift größer" disabled={!settings.canScale(1)} onclick={() => settings.scaleFont(1)}>A+</button>
    <button type="button" title="{activeTheme.title}, tippen wechselt" onclick={() => settings.nextTheme()}>
      <Icon name={activeTheme.icon} size={18} />
    </button>
  </div>
</header>

<style>
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
  }
  .logo {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 700;
    letter-spacing: 0.5px;
    font-size: calc(15px * var(--schrift));
  }
  .logo-mark {
    display: inline-grid;
    place-items: center;
    line-height: 1;
  }
  .logo-mark img {
    display: block;
    border-radius: 7px;
  }
  .compact {
    display: none;
  }
  .logo-name {
    color: var(--text);
    display: inline-flex;
    font-variant-numeric: tabular-nums;
    font-size: 30px;
    line-height: 1;
    letter-spacing: 0;
  }
  .logo-name span {
    display: inline-block;
  }

  .love-btn {
    margin-left: 8px;
    background: transparent;
    border: 0;
    padding: 4px 6px;
    cursor: pointer;
    color: #ef4444;
    line-height: 1;
    border-radius: 4px;
    transition: filter 0.15s, background 0.15s;
  }
  .love-btn :global(i) {
    font-size: calc(16px * var(--schrift));
    filter: drop-shadow(0 0 4px rgba(239, 68, 68, 0.45));
    animation: heartbeat 1.6s ease-in-out infinite;
    will-change: transform;
    transform: translateZ(0);
    backface-visibility: hidden;
  }
  .love-btn:hover {
    background: rgba(239, 68, 68, 0.08);
  }
  .love-btn:hover :global(i) {
    filter: drop-shadow(0 0 8px rgba(239, 68, 68, 0.75));
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .sep {
    width: 1px;
    height: 20px;
    background: var(--border);
    margin: 0 4px;
  }

  .theme-group {
    display: inline-flex;
    border: 1px solid var(--border-strong);
    border-radius: 3px;
    overflow: hidden;
    background: var(--surface-2);
  }
  .theme-btn {
    background: transparent;
    border: 0;
    padding: 5px 9px;
    color: var(--text-dim);
    cursor: pointer;
    display: grid;
    place-items: center;
  }
  .theme-btn + .theme-btn {
    border-left: 1px solid var(--border-strong);
  }
  .theme-btn:hover {
    color: var(--text);
  }
  .theme-btn.active {
    background: var(--text);
    color: var(--bg);
  }

  seiten-teilen {
    --seite-taste: 30px;
    font-size: calc(14px * var(--schrift));
    color: var(--text-dim);
  }
  seiten-teilen::part(taste) {
    border-radius: 3px;
  }
  seiten-teilen::part(taste):hover {
    color: var(--text);
    background: var(--surface-2);
  }

  @media (max-width: 640px) {
    .header {
      padding: 0 8px;
    }
    .logo {
      gap: 6px;
    }
    .logo-name {
      font-size: 22px;
    }
    .love-btn {
      margin-left: 0;
    }
  }

  @keyframes heartbeat {
    0%, 100% { transform: scale(1); }
    15% { transform: scale(1.2); }
    30% { transform: scale(1); }
    45% { transform: scale(1.1); }
    60% { transform: scale(1); }
  }

  @media (max-width: 960px) and (orientation: landscape) {
    .logo-name {
      font-size: 24px;
    }
  }

  @media (max-width: 900px) and (orientation: portrait), (max-width: 960px) and (orientation: landscape) {
    .header-right,
    .love-btn {
      display: none;
    }
    .header {
      padding: 0 4px 0 10px;
    }
    .logo {
      gap: 8px;
    }
    .compact {
      display: flex;
    }
    .compact button {
      width: 44px;
      height: 44px;
      display: grid;
      place-items: center;
      background: none;
      border: 0;
      color: var(--text-dim);
      font-family: var(--font-sans);
      font-size: 17px;
      font-weight: 600;
      letter-spacing: 0;
      cursor: pointer;
    }
    .compact button:disabled {
      color: var(--text-mute);
      opacity: 0.5;
    }
  }
</style>
