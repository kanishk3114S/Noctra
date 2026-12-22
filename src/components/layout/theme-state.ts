const STORAGE_KEY = "noctra:theme";
const PREFERS_LIGHT = "(prefers-color-scheme: light)";

export type ThemeChoice = "system" | "light" | "dark";

/** Anything else, including nothing saved, follows the device. */
export function toThemeChoice(saved: string | null): ThemeChoice {
  return saved === "light" || saved === "dark" ? saved : "system";
}

export function resolveTheme(choice: ThemeChoice, deviceIsLight: boolean): "light" | "dark" {
  if (choice !== "system") return choice;
  return deviceIsLight ? "light" : "dark";
}

/** Runs before first paint, so the wrong theme never flashes. The same rule as the two functions above. */
export const THEME_INIT_SCRIPT = `(()=>{let t=null;try{t=localStorage.getItem("${STORAGE_KEY}")}catch{}document.documentElement.dataset.theme=t==="light"||t==="dark"?t:matchMedia("${PREFERS_LIGHT}").matches?"light":"dark"})()`;

const listeners = new Set<() => void>();
let choice: ThemeChoice | null = null;

export function getThemeChoice(): ThemeChoice {
  if (choice === null) {
    try {
      choice = toThemeChoice(localStorage.getItem(STORAGE_KEY));
    } catch {
      choice = "system";
    }
  }
  return choice;
}

function apply(next: ThemeChoice) {
  choice = next;
  document.documentElement.dataset.theme = resolveTheme(next, matchMedia(PREFERS_LIGHT).matches);
  listeners.forEach((listener) => listener());
}

export function chooseTheme(next: ThemeChoice) {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked. The choice still works for this visit.
  }
  apply(next);
}

const onDeviceChange = () => apply(getThemeChoice());

/** Another tab chose a theme, or cleared everything it had saved. */
function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) apply(toThemeChoice(event.newValue));
}

export function subscribeToTheme(listener: () => void) {
  if (listeners.size === 0) {
    matchMedia(PREFERS_LIGHT).addEventListener("change", onDeviceChange);
    window.addEventListener("storage", onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    matchMedia(PREFERS_LIGHT).removeEventListener("change", onDeviceChange);
    window.removeEventListener("storage", onStorage);
  };
}
