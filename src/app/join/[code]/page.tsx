'use client';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import { Ticket, ArrowRight, LogIn } from 'lucide-react';

export default function JoinByCodePage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);

  const handleJoin = async () => {
    if (!user) {
      toast.error('Please sign in to join');
      router.push(`/auth/login?redirect=/join/${code}`);
      return;
    }

    setJoining(true);
    try {
      const { data } = await api.get(`/bookings/invite/${code}`);
      setJoined(true);
      toast.success(data.message || 'You joined the match!');
      if (data.booking?.eventId) {
        router.push(`/events/${data.booking.eventId}`);
      } else {
        router.push('/bookings');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid or expired invite code');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: '120px', paddingBottom: '80px', maxWidth: '520px' }}>
      <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%', background: 'var(--color-primary-soft)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px',
        }}>
          <Ticket size={36} className="text-primary" />
        </div>

        <h1 className="font-display text-3xl font-black mb-2">Join Match</h1>
        <p className="text-on-surface-variant mb-6">
          You&apos;ve been invited to join a Playo match. Use the invite code below to join the roster.
        </p>

        <div style={{
          padding: '20px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)',
          marginBottom: '32px', border: '2px dashed var(--border-default)',
        }}>
          <p className="text-xs font-black uppercase tracking-widest text-muted mb-2">Invite Code</p>
          <p className="text-2xl font-black tracking-widest">{code?.toUpperCase()}</p>
        </div>

        {user ? (
          <button
            className="btn btn-primary w-full py-5 font-black text-lg"
            onClick={handleJoin}
            disabled={joining || joined}
          >
            {joining ? 'Joining...' : joined ? 'Joined!' : (
              <>Join Match <ArrowRight size={20} style={{ marginLeft: 8 }} /></>
            )}
          </button>
        ) : (
          <Link href={`/auth/login?redirect=/join/${code}`} className="btn btn-primary w-full py-5 font-black">
            <LogIn size={20} style={{ marginRight: 8 }} /> Sign In to Join
          </Link>
        )}

        <Link href="/events" className="btn btn-ghost w-full mt-4">
          Browse Open Matches
        </Link>
      </div>
    </div>
  );
}
