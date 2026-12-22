// Size the clean display in physical pixels. Keep a single scale factor so
// non-16:9 windows preserve the camera framing, including rotated monitors.
export function nativeStageDpr(width: number, height: number, scale: number) {
  if (![width, height, scale].every(n => Number.isFinite(n) && n > 0)) return 1;
  return Math.min(scale, 3840 / Math.max(width, height), 2160 / Math.min(width, height));
}
