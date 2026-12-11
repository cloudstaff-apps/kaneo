const STORAGE_KEY = "kaneo:last-cost-center-id";

/** The cost center this browser last picked, used to pre-fill quick-add. */
export function getLastCostCenterId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function rememberCostCenterId(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // storage unavailable (private mode); pre-fill is a convenience only
  }
}
