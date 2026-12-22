const STORAGE_KEY = "noctra:sidebar";
const COLLAPSED = "collapsed";

/** Runs before first paint, so a collapsed sidebar never flashes open. */
export const SIDEBAR_INIT_SCRIPT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="${COLLAPSED}")document.documentElement.dataset.sidebar="${COLLAPSED}"}catch{}`;

const listeners = new Set<() => void>();

export function subscribeToSidebar(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isSidebarCollapsed() {
  return document.documentElement.dataset.sidebar === COLLAPSED;
}

export function toggleSidebar() {
  const collapse = !isSidebarCollapsed();
  if (collapse) document.documentElement.dataset.sidebar = COLLAPSED;
  else delete document.documentElement.dataset.sidebar;

  try {
    localStorage.setItem(STORAGE_KEY, collapse ? COLLAPSED : "expanded");
  } catch {
    // Storage can be blocked. The toggle still works for this visit.
  }
  listeners.forEach((listener) => listener());
}
