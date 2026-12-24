/** Fire this from anywhere (menu, header button) to open the Navigator pop-up. */
export const OPEN_NAVIGATOR_EVENT = "ventra:open-navigator";

/** Shortcut label shown on buttons and in the menu. */
export const NAVIGATOR_SHORTCUT = "Alt+N";

export function openNavigator() {
  window.dispatchEvent(new Event(OPEN_NAVIGATOR_EVENT));
}
