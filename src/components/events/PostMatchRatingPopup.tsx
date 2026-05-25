'use client';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePathname } from 'next/navigation';
import api from '@/lib/api';
import RatePlayersModal, { type RateablePlayer, type MatchRatingInfo } from './RatePlayersModal';

const DISMISS_KEY = 'playo_dismissed_ratings';

interface PendingMatch {
  eventId?: string;
  bookingId: string;
  sport: string;
  title?: string;
  venueName?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  players: RateablePlayer[];
}

function getDismissed(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(DISMISS_KEY) || '{}');
  } catch {
    return {};
  }
}

function dismissBooking(bookingId: string) {
  const dismissed = getDismissed();
  dismissed[bookingId] = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  localStorage.setItem(DISMISS_KEY, JSON.stringify(dismissed));
}

function isDismissed(bookingId: string): boolean {
  const dismissed = getDismissed();
  const until = dismissed[bookingId];
  if (!until) return false;
  if (Date.now() > until) {
    delete dismissed[bookingId];
    localStorage.setItem(DISMISS_KEY, JSON.stringify(dismissed));
    return false;
  }
  return true;
}

export default function PostMatchRatingPopup() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [pending, setPending] = useState<PendingMatch[]>([]);
  const [activeMatch, setActiveMatch] = useState<PendingMatch | null>(null);
  const [checked, setChecked] = useState(false);

  const fetchPending = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/users/pending-ratings');
      const list = (data.pending || []).filter(
        (m: PendingMatch) => !isDismissed(m.bookingId)
      );
      setPending(list);
      setActiveMatch((current) => {
        if (current && list.some((m: PendingMatch) => m.bookingId === current.bookingId)) {
          return current;
        }
        return list[0] || null;
      });
    } catch {
      /* silent */
    } finally {
      setChecked(true);
    }
  }, [user]);

  useEffect(() => {
    if (loading || !user) {
      setPending([]);
      setActiveMatch(null);
      setChecked(false);
      return;
    }
    if (pathname?.startsWith('/auth')) return;

    const timer = setTimeout(() => {
      fetchPending();
    }, 800);

    return () => clearTimeout(timer);
  }, [user, loading, pathname, fetchPending]);

  const handleClose = () => {
    if (activeMatch) {
      dismissBooking(activeMatch.bookingId);
    }
    const rest = pending.filter((p) => p.bookingId !== activeMatch?.bookingId);
    setPending(rest);
    setActiveMatch(rest[0] || null);
  };

  const handleComplete = () => {
    const rest = pending.filter((p) => p.bookingId !== activeMatch?.bookingId);
    setPending(rest);
    setActiveMatch(rest[0] || null);
    if (rest.length > 0) {
      fetchPending();
    }
  };

  if (!user || !checked || !activeMatch || activeMatch.players.length === 0) {
    return null;
  }

  const matchInfo: MatchRatingInfo = {
    bookingId: activeMatch.bookingId,
    sport: activeMatch.sport,
    title: activeMatch.title,
    venueName: activeMatch.venueName,
    date: activeMatch.date,
    startTime: activeMatch.startTime,
    endTime: activeMatch.endTime,
  };

  return (
    <RatePlayersModal
      match={matchInfo}
      players={activeMatch.players}
      currentUserId={user._id}
      onClose={handleClose}
      onComplete={handleComplete}
    />
  );
}
