export function validateOccupancy(maxAdults: number, maxChildren: number, maxOccupancy: number, baseOccupancy: number): boolean {
  return maxAdults >= 1 && maxChildren >= 0 && baseOccupancy >= 1 && baseOccupancy <= maxOccupancy && maxOccupancy <= maxAdults + maxChildren;
}

export function canPublishProperty(input: { roomTypes: number; ratePlans: number; activePolicy: boolean; address: boolean }): boolean {
  return input.roomTypes > 0 && input.ratePlans > 0 && input.activePolicy && input.address;
}
