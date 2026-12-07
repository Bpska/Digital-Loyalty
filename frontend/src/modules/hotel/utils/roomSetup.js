export function parseRoomNumbers(value) {
  const result = [];
  for (const token of String(value || '').split(',').map(value => value.trim()).filter(Boolean)) {
    const range = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      const start = Number(range[1]); const end = Number(range[2]);
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start || end - start >= 50) throw new Error('A room range must contain 1 to 50 room numbers in ascending order.');
      for (let number = start; number <= end; number++) result.push(String(number).padStart(range[1].length, '0'));
    } else {
      if (token.length > 40) throw new Error('Room numbers must be 40 characters or fewer.');
      result.push(token);
    }
  }
  const numbers = [...new Set(result)];
  if (numbers.length > 50) throw new Error('Add up to 50 rooms at a time.');
  return numbers;
}

export const selectedAmenityCodes = type => (type?.amenities || []).map(item => item.amenity?.code || item.code).filter(Boolean);
