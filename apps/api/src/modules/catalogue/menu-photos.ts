import { saveMediaImage } from '../../common/media-image';

/** Saves newly chosen item photos as files, so the database and menu responses carry only short links. */
export async function withStoredPhotos<T extends { menuDetails?: { image?: string; gallery?: string[] } | undefined }>(dto: T): Promise<T> {
  const menu = dto.menuDetails;
  if (!menu) return dto;
  const store = (value: string) => (value.startsWith('data:') ? saveMediaImage(value, 'menu') : Promise.resolve(value));
  if (menu.image) menu.image = await store(menu.image);
  if (menu.gallery) menu.gallery = await Promise.all(menu.gallery.map(store));
  return dto;
}
