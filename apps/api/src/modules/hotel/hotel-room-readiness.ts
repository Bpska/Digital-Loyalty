export type HotelRoomReadinessInput = { status: string; housekeepingStatus: string };
export type HotelRoomReadiness = 'READY' | 'CLEANING' | 'MAINTENANCE';

/** Operational check-in readiness; booking-date availability is evaluated separately. */
export function hotelRoomReadiness(room: HotelRoomReadinessInput): HotelRoomReadiness {
  if (room.status !== 'ACTIVE' || room.housekeepingStatus === 'OUT_OF_SERVICE') return 'MAINTENANCE';
  if (room.housekeepingStatus === 'CLEAN' || room.housekeepingStatus === 'INSPECTED') return 'READY';
  return 'CLEANING';
}
