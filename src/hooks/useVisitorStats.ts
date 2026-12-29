import { useEffect, useState } from 'react';

export interface VisitorStats {
  online: number | null;
  todayVisits: number | null;
  totalVisits: number | null;
  todayDate: string | null;
  loading: boolean;
  error: boolean;
}

const VISITOR_ID_KEY = 'unar_visitor_id_v1';
const VISIT_COUNTED_KEY = 'unar_visit_counted_v1';
const HEARTBEAT_MS = 15_000;

function getOrCreateVisitorId(): string {
  try {
    const existing = sessionStorage.getItem(VISITOR_ID_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
    const id = `u_${rand}`.slice(0, 48);
    sessionStorage.setItem(VISITOR_ID_KEY, id);
    return id;
  } catch {
    return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

function shouldCountNewVisit(): boolean {
  try {
    if (sessionStorage.getItem(VISIT_COUNTED_KEY) === '1') {
      return false;
    }
    sessionStorage.setItem(VISIT_COUNTED_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

export function useVisitorStats(): VisitorStats {
  const [stats, setStats] = useState<VisitorStats>({
    online: null,
    todayVisits: null,
    totalVisits: null,
    todayDate: null,
    loading: true,
    error: false
  });

  useEffect(() => {
    let active = true;
    const clientId = getOrCreateVisitorId();
    const countVisit = shouldCountNewVisit();

    const applyPayload = (data: {
      ok?: boolean;
      online?: number;
      todayVisits?: number;
      totalVisits?: number;
      todayDate?: string;
    }) => {
      if (!active || !data?.ok) return;
      setStats({
        online: typeof data.online === 'number' ? data.online : null,
        todayVisits: typeof data.todayVisits === 'number' ? data.todayVisits : null,
        totalVisits: typeof data.totalVisits === 'number' ? data.totalVisits : null,
        todayDate: typeof data.todayDate === 'string' ? data.todayDate : null,
        loading: false,
        error: false
      });
    };

    const registerVisit = async () => {
      try {
        const res = await fetch('/api/stats/visit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId, countVisit })
        });
        if (!res.ok) throw new Error('stats visit failed');
        applyPayload(await res.json());
      } catch {
        if (active) {
          setStats((prev) => ({ ...prev, loading: false, error: true }));
        }
      }
    };

    const sendHeartbeat = async () => {
      try {
        const res = await fetch('/api/stats/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId })
        });
        if (!res.ok) throw new Error('heartbeat failed');
        applyPayload(await res.json());
      } catch {
        // Keep last known numbers quietly during transient network blips
      }
    };

    const sendLeave = () => {
      try {
        const payload = JSON.stringify({ clientId });
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
          navigator.sendBeacon('/api/stats/leave', blob);
        }
      } catch {}
    };

    void registerVisit();

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        void sendHeartbeat();
      }
    }, HEARTBEAT_MS);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        void sendHeartbeat();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', sendLeave);
    window.addEventListener('beforeunload', sendLeave);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', sendLeave);
      window.removeEventListener('beforeunload', sendLeave);
      sendLeave();
    };
  }, []);

  return stats;
}
