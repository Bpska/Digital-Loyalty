import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { adminService } from '../services/adminService';
import { apiError } from '../lib/api';
const ControlContext = createContext(null);
export function ControlProvider({ children }) {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const busy = useRef(false);
  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const next = await adminService.getControlOverview();
      setOverview(next);
      setError('');
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 30000);
    return () => clearInterval(timer);
  }, [refresh]);
  return (
    <ControlContext.Provider value={{ overview, error, loading, refresh }}>
      {children}
    </ControlContext.Provider>
  );
}
export function useControl() {
  return useContext(ControlContext);
}
