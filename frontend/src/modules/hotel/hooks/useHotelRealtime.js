import { useEffect, useCallback } from 'react';

const HOTEL_CHANNEL_NAME = 'klyro_hotel_pms_realtime';

export const HOTEL_EVENTS = {
  BOOKING_CHANGED: 'BOOKING_CHANGED',
  RESTRICTION_CHANGED: 'RESTRICTION_CHANGED',
  KYC_UPLOADED: 'KYC_UPLOADED',
  MAINTENANCE_CHANGED: 'MAINTENANCE_CHANGED',
  HOUSEKEEPING_CHANGED: 'HOUSEKEEPING_CHANGED',
  CHAT_MESSAGE: 'CHAT_MESSAGE',
  FOLIO_SETTLED: 'FOLIO_SETTLED',
};

class HotelRealtimeBus {
  constructor() {
    this.channel = typeof window !== 'undefined' && 'BroadcastChannel' in window
      ? new BroadcastChannel(HOTEL_CHANNEL_NAME)
      : null;

    if (this.channel) {
      this.channel.onmessage = (event) => {
        if (event?.data?.type) {
          window.dispatchEvent(new CustomEvent(`hotel:${event.data.type}`, { detail: event.data.payload }));
        }
      };
    }
  }

  emit(eventType, payload = {}) {
    const message = { type: eventType, payload, timestamp: Date.now() };
    if (this.channel) {
      try {
        this.channel.postMessage(message);
      } catch (err) {
        console.warn('Realtime channel postMessage error:', err);
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(`hotel:${eventType}`, { detail: payload }));
    }
  }
}

export const hotelRealtimeBus = new HotelRealtimeBus();

/**
 * Custom React hook to subscribe to Hotel Real-Time Events
 */
export function useHotelRealtime(eventType, handler) {
  const stableHandler = useCallback(handler, [handler]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const eventName = `hotel:${eventType}`;
    const listener = (customEvent) => {
      stableHandler(customEvent.detail);
    };

    window.addEventListener(eventName, listener);
    return () => {
      window.removeEventListener(eventName, listener);
    };
  }, [eventType, stableHandler]);

  return {
    broadcast: (payload) => hotelRealtimeBus.emit(eventType, payload),
  };
}

