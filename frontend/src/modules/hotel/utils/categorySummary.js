export function categorySummary(type, rooms) {
  const categoryRooms = rooms.filter(room => room.roomTypeId === type.id);
  const media = new Map();
  const add = (item, room) => {
    if (!item.url) return;
    const key = `${item.url}|${item.tag}`;
    const previous = media.get(key);
    if (previous) { if (room && !previous.roomNumbers.includes(room.number)) previous.roomNumbers.push(room.number); return; }
    media.set(key, { ...item, roomNumbers: room ? [room.number] : [], categoryUpload: !room });
  };
  for (const item of type.mediaAssets || []) add(item);
  for (const room of categoryRooms) if (room.usesOwnMedia) for (const item of room.mediaAssets || []) add(item, room);
  return { rooms: categoryRooms, mediaAssets: [...media.values()].sort((a, b) => Number(Boolean(b.isCover)) - Number(Boolean(a.isCover))) };
}
