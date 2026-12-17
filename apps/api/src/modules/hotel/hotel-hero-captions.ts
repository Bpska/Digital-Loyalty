export function publicHotelHeroCaptions(photos: readonly unknown[], value: unknown) {
  if (!Array.isArray(value)) return [];
  const captions = new Map<string, { url: string; title: string; subtitle: string }>();
  for (const item of value as unknown[]) {
    if (!item || typeof item !== 'object') continue;
    const { url, title, subtitle } = item as Record<string, unknown>;
    if (typeof url !== 'string' || !photos.includes(url)) continue;
    const cleanTitle = typeof title === 'string' ? title.trim().slice(0, 120) : '';
    const cleanSubtitle = typeof subtitle === 'string' ? subtitle.trim().slice(0, 240) : '';
    if (cleanTitle || cleanSubtitle) captions.set(url, { url, title: cleanTitle, subtitle: cleanSubtitle });
  }
  return [...new Set(photos)].flatMap(photo => {
    const caption = typeof photo === 'string' ? captions.get(photo) : undefined;
    return caption ? [caption] : [];
  });
}
