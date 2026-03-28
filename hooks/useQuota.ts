'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDeviceId } from './useDeviceId';

const STORAGE_KEY = 'wc-roaster-quota';

interface QuotaState {
  count: number;
  remaining: number;
  limit: number;
  isOverLimit: boolean;
}

function getLocalQuota(): { date: string; count: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const today = new Date().toISOString().slice(0, 10);
      if (parsed.date === today) return parsed;
    }
  } catch { /* ignore */ }
  return { date: new Date().toISOString().slice(0, 10), count: 0 };
}

export function useQuota() {
  const deviceId = useDeviceId();
  const [quota, setQuota] = useState<QuotaState>({
    count: 0, remaining: 3, limit: 3, isOverLimit: false,
  });

  const refresh = useCallback(async () => {
    if (!deviceId) return;
    try {
      const res = await fetch('/api/quota', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId }),
      });
      if (res.ok) {
        setQuota(await res.json());
      }
    } catch {
      const local = getLocalQuota();
      setQuota({
        count: local.count,
        remaining: Math.max(0, 3 - local.count),
        limit: 3,
        isOverLimit: local.count >= 3,
      });
    }
  }, [deviceId]);

  const incrementLocal = useCallback(() => {
    const local = getLocalQuota();
    local.count += 1;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(local));
  }, []);

  useEffect(() => {
    if (!deviceId) return;
    let active = true;

    void (async () => {
      try {
        const res = await fetch('/api/quota', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId }),
        });
        if (!res.ok || !active) return;
        const next = await res.json();
        if (active) {
          setQuota(next);
        }
      } catch {
        if (!active) return;
        const local = getLocalQuota();
        setQuota({
          count: local.count,
          remaining: Math.max(0, 3 - local.count),
          limit: 3,
          isOverLimit: local.count >= 3,
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [deviceId]);

  return { ...quota, deviceId, refresh, incrementLocal };
}
