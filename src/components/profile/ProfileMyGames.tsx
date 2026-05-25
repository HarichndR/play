'use client';
import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import {
  Calendar, Clock, MapPin, Users, ShieldCheck, UserCheck, UserX, Target, Zap, Trophy, CircleDot,
} from 'lucide-react';
import { SPORT_LABELS } from '@/lib/constants';
import styles from '@/app/profile/profile.module.css';

const SPORT_ICONS: Record<string, typeof Target> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

export default function ProfileMyGames() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchHosted = useCallback(() => {
    api.get('/events/my?hosted=true&limit=30')
      .then(({ data }) => setEvents(data.events || []))
      .catch(() => toast.error('Failed to load your hosted games'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchHosted();
  }, [fetchHosted]);

  const handleApprove = async (eventId: string, playerId: string) => {
    setProcessingId(playerId);
    try {
      await api.patch(`/events/${eventId}/players/${playerId}/approve`);
      toast.success('Player approved!');
      fetchHosted();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to approve');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (eventId: string, playerId: string) => {
    setProcessingId(playerId);
    try {
      await api.patch(`/events/${eventId}/players/${playerId}/reject`);
      toast.success('Request declined');
      fetchHosted();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to decline');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className={styles.tabSkeleton}>
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '160px', borderRadius: '16px' }} />
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className={styles.emptyTab}>
        <p>You haven&apos;t hosted any games yet.</p>
        <p className={styles.emptySub}>
          Book a court and get it confirmed by admin — your game will appear here to manage join requests.
        </p>
        <a href="/venues" className="btn btn-primary">Book a court</a>
      </div>
    );
  }

  return (
    <div className={styles.listStack}>
      {events.map((event) => {
        const SportIcon = SPORT_ICONS[event.sport] || CircleDot;
        const pending = (event.players || []).filter(
          (p: any) => p.status === 'pending_host_approval'
        );
        const accepted = (event.players || []).filter(
          (p: any) => p.status === 'accepted' || p.status === 'invited'
        );

        return (
          <div key={event._id} className={styles.gameHostCard}>
            <div className={styles.listCard}>
              <div className={styles.listCardIcon}>
                <SportIcon size={28} />
              </div>
              <div className={styles.listCardBody}>
                <div className={styles.listCardTop}>
                  <h4>{event.title}</h4>
                  <span className={styles.hostBadge}>HOST</span>
                </div>
                <p className={styles.listCardSub}>
                  {SPORT_LABELS[event.sport] || event.sport} · {event.venue?.name}
                </p>
                <div className={styles.listCardMeta}>
                  <span><Calendar size={14} /> {new Date(event.date).toLocaleDateString()}</span>
                  <span><Clock size={14} /> {event.startTime} – {event.endTime}</span>
                  <span><Users size={14} /> {accepted.length}/{event.maxPlayers} players</span>
                </div>
              </div>
              <Link href={`/events/${event._id}`} className={styles.linkSm}>
                Open →
              </Link>
            </div>

            {pending.length > 0 && (
              <div className={styles.joinRequestsBox}>
                <h5 className={styles.joinRequestsTitle}>
                  <ShieldCheck size={18} /> Join requests ({pending.length})
                </h5>
                {pending.map((req: any) => {
                  const pid = req.user?._id || req.user;
                  return (
                    <div key={pid} className={styles.joinRequestRow}>
                      <div className={styles.joinRequestUser}>
                        <div className={styles.requestAvatar}>
                          {req.user?.avatar ? (
                            <img src={req.user.avatar} alt="" />
                          ) : (
                            req.user?.name?.charAt(0)
                          )}
                        </div>
                        <div>
                          <p className={styles.requestName}>{req.user?.name || 'Athlete'}</p>
                          <p className={styles.requestSkill}>
                            {(req.user?.skillLevel || 'beginner').toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <div className={styles.joinRequestActions}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '8px 14px', fontSize: '12px' }}
                          disabled={processingId === pid}
                          onClick={() => handleApprove(event._id, pid)}
                        >
                          <UserCheck size={14} /> Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: '8px 14px', fontSize: '12px', color: '#dc2626' }}
                          disabled={processingId === pid}
                          onClick={() => handleReject(event._id, pid)}
                        >
                          <UserX size={14} /> Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {pending.length === 0 && (
              <p className={styles.noRequests}>No pending join requests for this game.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
