// Optional local QA. Only emit numeric band levels and outbound lighting
// values, never PCM, file paths or now-playing metadata. Default off.
const until = process.env.WOMP_TIMING_PROBE === '1' ? Date.now() + 15 * 60_000 : 0;
module.exports = function probe(kind, values) {
  if (!until || Date.now() >= until || !process.stdout.writable || process.stdout.writableNeedDrain) return;
  process.stdout.write(`womp-${kind} ${Date.now()} ${values.join(' ')}\n`);
};
