export type Theme = "light" | "dark";

/** Also read by the inline script in index.html, which applies the theme before the page paints. */
const STORAGE_KEY = "carpick.theme";

/** The appearance the user picked with the switch, or undefined if they never have. */
export function loadSavedTheme(): Theme | undefined {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : undefined;
  } catch {
    return undefined;
  }
}

/** The user's own pick wins; until they make one, the device's light/dark setting decides. */
export function startingTheme(
  saved: Theme | undefined,
  devicePrefersDark: boolean,
): Theme {
  return saved ?? (devicePrefersDark ? "dark" : "light");
}

/** Remembers the appearance; failing to save only means the next visit follows the device. */
export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private browsing can refuse storage; the switch still works for this visit.
  }
}
