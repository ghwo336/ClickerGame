const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

export function formatNumber(n: number): string {
  if (!isFinite(n)) return '0';
  if (n < 0) return '-' + formatNumber(-n);
  if (n < 1000) {
    if (Number.isInteger(n)) return n.toString();
    return n.toFixed(1);
  }

  let tier = 0;
  let scaled = n;
  while (scaled >= 1000 && tier < SUFFIXES.length - 1) {
    scaled /= 1000;
    tier++;
  }

  if (tier >= SUFFIXES.length) {
    return n.toExponential(2);
  }

  const display = scaled >= 100 ? Math.floor(scaled).toString() : scaled.toFixed(scaled >= 10 ? 1 : 2);
  return display + SUFFIXES[tier];
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}시간`);
  if (m > 0) parts.push(`${m}분`);
  parts.push(`${s}초`);
  return parts.join(' ');
}
