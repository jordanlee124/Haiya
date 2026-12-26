const UNITS = ['', 'K', 'M', 'B', 'T'];

export function fmt(n) {
  if (n < 10 && n % 1) return n.toFixed(1);
  let u = 0;
  while (n >= 999.5 && u < UNITS.length - 1) { n /= 1000; u++; }
  if (n >= 1e6) return n.toExponential(1);
  return (u && n < 100 ? n.toFixed(1) : Math.floor(n)) + UNITS[u];
}

export function fmtTime(seconds) {
  const m = Math.floor(seconds / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d) return `${d} d ${h % 24} h`;
  return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
}

export const showStat = {
  num: fmt,
  rate: v => `${v.toFixed(2)}/s`,
  persec: v => `${fmt(v)}/s`,
  pct: v => `${(v * 100).toFixed(v < 0.995 && (v * 100) % 1 > 0.05 ? 1 : 0)}%`,
  secs: v => `${v}s`,
  mult: v => `×${v.toFixed(2)}`,
};

// Two units at most: 2d 4h, 3h 20m, 4m 10s.
export function fmtTime(ms) {
  const s = Math.max(1, Math.ceil(ms / 1000));
  const two = (big, a, small, b) => (small ? `${big}${a} ${small}${b}` : `${big}${a}`);
  if (s < 60) return `${s}s`;
  if (s < 3600) return two(Math.floor(s / 60), 'm', s % 60, 's');
  if (s < 86400) return two(Math.floor(s / 3600), 'h', Math.floor(s / 60) % 60, 'm');
  return two(Math.floor(s / 86400), 'd', Math.floor(s / 3600) % 24, 'h');
}
