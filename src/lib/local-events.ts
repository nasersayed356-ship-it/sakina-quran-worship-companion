/** Same-tab notification that device-local SAKINA data changed. */
export const LOCAL_DATA_CHANGED_EVENT = "sakina:local-data-changed";

export function notifyLocalDataChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LOCAL_DATA_CHANGED_EVENT));
  }
}
