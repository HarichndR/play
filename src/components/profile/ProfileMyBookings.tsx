'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Calendar, Clock, MapPin, Target, Zap, Trophy, CircleDot } from 'lucide-react';
import { SPORT_LABELS } from '@/lib/constants';
import styles from '@/app/profile/profile.module.css';

const SPORT_ICONS: Record<string, typeof Target> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

function statusStyle(status: string, paymentStatus?: string) {
  if (status === 'confirmed') return { bg: 'rgba(21,128,61,0.1)', color: '#16a34a', label: 'CONFIRMED' };
  if (status === 'cancelled') return { bg: 'rgba(220,38,38,0.08)', color: '#dc2626', label: 'CANCELLED' };
  if (paymentStatus === 'paid') return { bg: 'rgba(59,130,246,0.1)', color: '#2563eb', label: 'AWAITING ADMIN' };
  return { bg: 'rgba(234,179,8,0.1)', color: '#ca8a04', label: 'PENDING PAYMENT' };
}

export default function ProfileMyBookings() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/bookings/my?limit=50')
      .then(({ data }) => setBookings(data.bookings || []))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className={styles.tabSkeleton}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '120px', borderRadius: '16px' }} />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className={styles.emptyTab}>
        <p>No venue bookings yet.</p>
        <a href="/venues" className="btn btn-primary">Book a court</a>
      </div>
    );
  }

  return (
    <div className={styles.listStack}>
      {bookings.map((b) => {
        const SportIcon = SPORT_ICONS[b.sport] || CircleDot;
        const st = statusStyle(b.status, b.paymentStatus);
        return (
          <div key={b._id} className={styles.listCard}>
            <div className={styles.listCardIcon}>
              <SportIcon size={28} />
            </div>
            <div className={styles.listCardBody}>
              <div className={styles.listCardTop}>
                <h4>{b.venue?.name || 'Arena'}</h4>
                <span className={styles.statusPill} style={{ background: st.bg, color: st.color }}>
                  {st.label}
                </span>
              </div>
              <p className={styles.listCardSub}>
                {SPORT_LABELS[b.sport] || b.sport} · {b.court?.name || 'Court'}
              </p>
              <div className={styles.listCardMeta}>
                <span><Calendar size={14} /> {new Date(b.date).toLocaleDateString()}</span>
                <span><Clock size={14} /> {b.startTime} – {b.endTime}</span>
                <span><MapPin size={14} /> {b.venue?.location?.city?.name || b.venue?.location?.city || '—'}</span>
              </div>
              {b.status === 'pending' && b.paymentStatus === 'paid' && (
                <p className={styles.pendingNote}>
                  Payment received. Admin will confirm your booking soon.
                </p>
              )}
            </div>
            <div className={styles.listCardAside}>
              <p className={styles.priceTag}>₹{b.totalAmount}</p>
              {b.eventId && b.status === 'confirmed' && (
                <a href={`/events/${b.eventId}`} className={styles.linkSm}>View game →</a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
