'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { Calendar, Target, Zap, Trophy, CircleDot } from 'lucide-react';
import { SPORT_LABELS } from '@/lib/constants';
import styles from '@/app/profile/profile.module.css';

const SPORT_ICONS: Record<string, typeof Target> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

export default function ProfileJoinedGames() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/events/my?joined=true&limit=30')
      .then(({ data }) => setEvents(data.events || []))
      .catch(() => toast.error('Failed to load joined games'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className={styles.tabSkeleton}>
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '100px', borderRadius: '16px' }} />
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className={styles.emptyTab}>
        <p>You haven&apos;t joined any community games yet.</p>
        <Link href="/events" className="btn btn-primary">Browse open matches</Link>
      </div>
    );
  }

  return (
    <div className={styles.listStack}>
      {events.map((e) => {
        const SportIcon = SPORT_ICONS[e.sport] || CircleDot;
        const myRecord = e.players?.find(
          (p: any) => (p.user?._id || p.user) === e._currentUserId
        );
        return (
          <div key={e._id} className={styles.listCard}>
            <div className={styles.listCardIcon}>
              <SportIcon size={28} />
            </div>
            <div className={styles.listCardBody}>
              <h4>{e.title}</h4>
              <p className={styles.listCardSub}>
                Host: {e.organizer?.name} · {SPORT_LABELS[e.sport] || e.sport}
              </p>
              <p className={styles.listCardMeta}>
                <Calendar size={14} /> {new Date(e.date).toLocaleDateString()} · {e.status}
              </p>
            </div>
            <Link href={`/events/${e._id}`} className={styles.linkSm}>View →</Link>
          </div>
        );
      })}
    </div>
  );
}
