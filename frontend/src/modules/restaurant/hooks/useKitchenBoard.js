import { useCallback, useEffect, useState } from 'react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { useFloor } from './useFloor';

const POLL_MS = 5000;

/** Live kitchen tickets (GET /business/restaurant/kitchen) enriched with table and station names. */
export function useKitchenBoard(branchId) {
  const floor = useFloor(branchId);
  const [raw, setRaw] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    if (!branchId) return;
    try {
      const res = await restaurantApi.getKitchenTickets(branchId);
      setRaw(Array.isArray(res) ? res : res?.data || []);
      setError('');
    } catch (e) {
      setError(e?.message || 'Could not load kitchen tickets');
    }
    setNow(Date.now());
  }, [branchId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const tableBySession = new Map();
  floor.sessions.forEach((s) => tableBySession.set(s.id, floor.tables.find((t) => t.id === s.tableId)));
  const stationById = new Map(floor.stations.map((s) => [s.id, s]));

  const tickets = raw.map((t) => ({
    id: t.id,
    label: `KOT #${t.sequence}`,
    status: t.status,
    table: tableBySession.get(t.tableSessionId)?.name || 'Table',
    station: stationById.get(t.stationId)?.name || 'Kitchen',
    stationId: t.stationId,
    sessionId: t.tableSessionId,
    elapsed: Math.max(0, Math.floor((now - new Date(t.createdAt).getTime()) / 60000)),
    lines: (t.lines || []).map((l) => ({ id: l.id, name: l.itemName, qty: Number(l.qty), note: l.note || null })),
  }));

  const setStatus = async (ticketId, status) => {
    setBusyId(ticketId);
    setError('');
    try {
      await restaurantApi.updateTicketStationStatus(ticketId, status);
      await load();
    } catch (e) {
      setError(e?.message || 'Could not update ticket');
    } finally {
      setBusyId('');
    }
  };

  return { tickets, stations: floor.stations, error: error || floor.error, busyId, setStatus };
}
