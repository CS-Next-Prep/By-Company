interface NetworkHint {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorHints extends Navigator {
  connection?: NetworkHint;
  deviceMemory?: number;
}

export function isLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorHints;
  const conn = nav.connection;
  if (conn?.saveData) return true;
  if (conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return true;
  return false;
}
