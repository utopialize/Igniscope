const HOUR = 3_600_000;

export function floorToHour(date: Date): Date {
  const result = new Date(date);
  result.setMinutes(0, 0, 0);
  return result;
}

export function hoursBetween(older: string | Date, newer: string | Date): number {
  return (new Date(newer).getTime() - new Date(older).getTime()) / HOUR;
}

export function formatDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  }).format(new Date(value));
}

export function formatRelative(value: string | Date, now = new Date()): string {
  const hours = Math.max(0, hoursBetween(value, now));
  if (hours < 1) {
    const minutes = Math.max(1, Math.round(hours * 60));
    return `il y a ${minutes} min`;
  }
  if (hours < 48) return `il y a ${Math.round(hours)} h`;
  return `il y a ${Math.round(hours / 24)} j`;
}

export function buildHourRange(end: Date, count = 168): Date[] {
  const endHour = floorToHour(end);
  return Array.from({ length: count }, (_, index) => new Date(endHour.getTime() - (count - 1 - index) * HOUR));
}

export function selectedHourIndex(start: Date, selected: Date): number {
  return Math.max(0, Math.min(167, Math.round(hoursBetween(start, selected))));
}
