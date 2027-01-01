import {
  DEFAULT_SETTINGS,
  FONT_SCALE,
  type CopyFormat,
  type Settings,
  type ThemeMode,
} from "../storage/schema";
import { loadSettings, saveSettings } from "../storage/settings";

class SettingsStore {
  state = $state<Settings>({ ...DEFAULT_SETTINGS });
  loaded = $state<boolean>(false);

  init(): void {
    this.state = loadSettings();
    this.applyTheme(this.state.theme);
    this.applyFontScale();
    matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => this.applyBarColor());
    this.loaded = true;
  }

  update(patch: Partial<Settings>): void {
    this.state = { ...this.state, ...patch };
    saveSettings(this.state);
    if (patch.theme) this.applyTheme(patch.theme);
    if (patch.fontScale) this.applyFontScale();
  }

  setTheme(theme: ThemeMode): void {
    this.update({ theme });
  }

  /** Hell, Dunkel, System, der Reihe nach */
  nextTheme(): void {
    const order: ThemeMode[] = ["light", "dark", "system"];
    this.setTheme(order[(order.indexOf(this.state.theme) + 1) % order.length]);
  }

  canScale(direction: 1 | -1): boolean {
    return this.scaled(direction) !== this.state.fontScale;
  }

  scaleFont(direction: 1 | -1): void {
    this.update({ fontScale: this.scaled(direction) });
  }

  private scaled(direction: 1 | -1): number {
    const next = this.state.fontScale + direction * FONT_SCALE.step;
    return Number(Math.max(FONT_SCALE.min, Math.min(FONT_SCALE.max, next)).toFixed(1));
  }

  setCopyFormat(copyFormat: CopyFormat): void {
    this.update({ copyFormat });
  }

  setCopyWithAlpha(copyWithAlpha: boolean): void {
    this.update({ copyWithAlpha });
  }

  private applyTheme(theme: ThemeMode): void {
    const html = document.documentElement;
    html.setAttribute("data-theme", theme);
    this.applyBarColor();
  }

  private applyFontScale(): void {
    document.documentElement.style.setProperty("--schrift-stufe", String(this.state.fontScale));
  }

  /** Die Leiste des Systems über der App trägt dieselbe Farbe wie der Kopf */
  private applyBarColor(): void {
    const surface = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", surface);
  }
}

export const settings = new SettingsStore();
