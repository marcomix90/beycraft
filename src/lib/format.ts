/** 83456 ms -> "1:23,4"; 9876 ms -> "9,8" (with `decimals` digits after the comma). */
export function formatTime(ms: number, decimals = 1): string {
  const totalSeconds = ms / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const factor = 10 ** decimals;
  const seconds = Math.floor((totalSeconds - minutes * 60) * factor) / factor;
  const s = seconds.toFixed(decimals).replace('.', ',');
  return minutes > 0 ? `${minutes}:${s.padStart(decimals + 3, '0')}` : s;
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleString('de-DE', {
    day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}
