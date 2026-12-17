/** Formats de date et d'heure en français, comme sur la maquette (« 19 h 22 », « dans 2 h 10 »). */

const pad = (n: number) => String(n).padStart(2, '0');

export function formatTime(date: Date) {
  return `${date.getHours()} h ${pad(date.getMinutes())}`;
}

export function formatCountdown(target: Date, now = new Date()) {
  const minutes = Math.round((target.getTime() - now.getTime()) / 60000);
  if (minutes <= 0) return 'maintenant';
  if (minutes < 60) return `dans ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `dans ${h} h` : `dans ${h} h ${pad(m)}`;
}

export function formatDayLabel(date: Date, now = new Date()) {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(date) - start(now)) / 86400000);
  if (days === 0) return date.getHours() >= 18 ? 'Ce soir' : "Aujourd'hui";
  if (days === 1) return 'Demain';
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

export function formatToday(now = new Date()) {
  const label = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatShortDate(date: Date) {
  const month = new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(date).replace('.', '');
  return { day: String(date.getDate()), month: month.toUpperCase() };
}
