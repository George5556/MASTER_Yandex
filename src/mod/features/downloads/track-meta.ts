export function getTrackTitle(trackMeta: any): string {
  const title = typeof trackMeta?.title === "string" ? trackMeta.title.trim() : "";
  if (!title) return "Без названия";

  const version = typeof trackMeta?.version === "string" ? trackMeta.version.trim() : "";
  return version ? `${title} (${version})` : title;
}

export function getTrackArtists(trackMeta: any): string {
  if (!Array.isArray(trackMeta?.artists)) return "Неизвестный исполнитель";

  const names = trackMeta.artists
    .map((artist: any) => (typeof artist === "string" ? artist : artist?.name))
    .filter((name: unknown): name is string => typeof name === "string" && name.trim().length > 0)
    .map((name: string) => name.trim());

  return names.length > 0 ? names.join(", ") : "Неизвестный исполнитель";
}

export function isTrackAvailable(trackMeta: any): boolean {
  if (!trackMeta || typeof trackMeta !== "object") return false;
  if (trackMeta.available === false) return false;
  if (trackMeta.isAvailable === false) return false;
  return true;
}

export function formatTrackLabel(trackMeta: any): string {
  return `${getTrackArtists(trackMeta)} — ${getTrackTitle(trackMeta)}`;
}
