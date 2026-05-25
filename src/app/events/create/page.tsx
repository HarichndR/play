'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Users,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  PlusCircle,
  AlertCircle,
  ArrowLeft,
  Globe,
  Lock,
  ChevronRight,
  Zap,
  Target,
  CircleDot,
  FileText,
  Activity
} from 'lucide-react';

const SPORT_ICONS: Record<string, any> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

export default function CreateEventPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchBookings = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings/my');
      // Only confirmed bookings can be hosted as events
      const confirmed = (data.bookings || []).filter(
        (b: any) => b.status === 'confirmed' && !b.eventId
      );
      setBookings(confirmed);
    } catch {
      toast.error('Failed to load your slot bookings');
    } finally {
      setTimeout(() => setLoading(false), 0);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      toast.error('Please log in to host a match');
      router.push('/auth/login');
      return;
    }
    if (user) {
      fetchBookings();
    }
  }, [user, authLoading, router, fetchBookings]);

  const handleSelectBooking = (booking: any) => {
    setSelectedBooking(booking);
    // Autofill default title
    const sportName = booking.sport.replace('_', ' ').toUpperCase();
    const venueName = booking.venue?.name || 'Premium Arena';
    setTitle(`Casual ${sportName} Match @ ${venueName}`);
    setMaxPlayers(booking.court?.maxPlayers || 6);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) {
      toast.error('Please select a booking slot first');
      return;
    }
    if (!title.trim()) {
      toast.error('Please provide a match title');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/events', {
        bookingId: selectedBooking._id,
        title,
        description,
        maxPlayers,
        isPublic,
      });
      toast.success('Your Match is live and open for requests!');
      router.push(`/events/${data.event._id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create match event');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="container" style={{ paddingTop: '120px', textAlign: 'center' }}>
        <div className="skeleton" style={{ height: '200px', borderRadius: 'var(--radius-xl)', maxWidth: '600px', margin: '0 auto' }} />
      </div>
    );
  }

  return (
    <div className="page-layout" style={{ paddingTop: '80px', paddingBottom: '120px' }}>
      <div className="container" style={{ maxWidth: '800px' }}>

        {/* Back and Title */}
        <div style={{ marginBottom: '32px' }}>
          <button
            onClick={() => selectedBooking ? setSelectedBooking(null) : router.push('/events')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              marginBottom: '16px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}
          >
            <ArrowLeft size={16} /> Back {selectedBooking ? 'to Slots' : 'to Matches'}
          </button>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            Host an <span className="text-gradient">Open Match</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '6px', margin: 0 }}>
            {selectedBooking ? 'Fill details to let other sport enthusiasts request and join your play session.' : 'Select one of your confirmed venue slot bookings to host.'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {!selectedBooking ? (
            <motion.div
              key="select-booking"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {bookings.length === 0 ? (
                <div
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-2xl)',
                    padding: '64px 32px',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ display: 'inline-flex', padding: '16px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--color-danger)', marginBottom: '24px' }}>
                    <AlertCircle size={40} />
                  </div>
                  <h3 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0 0 12px', color: 'var(--text-primary)' }}>
                    No Booking Found
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', maxWidth: '480px', margin: '0 auto 32px', lineHeight: 1.6 }}>
                    To host an open match event, you must have an active, confirmed court slot booking.
                  </p>
                  <button
                    onClick={() => router.push('/')}
                    className="btn btn-primary px-8 py-4 font-black"
                    style={{ borderRadius: 'var(--radius-xl)' }}
                  >
                    BOOK A SLOT NOW
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px' }}>
                    Your Confirmed Slot Bookings ({bookings.length})
                  </h3>
                  {bookings.map((booking) => {
                    const SportIcon = SPORT_ICONS[booking.sport] || Activity;
                    return (
                      <div
                        key={booking._id}
                        onClick={() => handleSelectBooking(booking)}
                        style={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-default)',
                          borderRadius: 'var(--radius-xl)',
                          padding: '24px',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          transition: 'all 0.2s',
                        }}
                        className="hover:scale-[1.01] hover:border-primary"
                      >
                        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', borderRadius: '12px', background: 'var(--color-primary-glow)', color: 'var(--color-primary)' }}>
                            <SportIcon size={24} />
                          </div>
                          <div>
                            <h4 style={{ margin: 0, fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                              {booking.venue?.name || 'Arena Session'}
                            </h4>
                            <div style={{ display: 'flex', gap: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={14} /> {new Date(booking.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={14} /> {booking.timeSlot}</span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={14} /> {booking.venue?.location?.city || 'Pune'}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--color-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontWeight: 800,
                            fontSize: '13px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            cursor: 'pointer'
                          }}
                        >
                          Select <ChevronRight size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="fill-details"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {/* Target Summary Card */}
              <div
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-xl)',
                  padding: '20px 24px',
                  marginBottom: '28px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <span style={{ fontSize: '9px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', background: 'var(--color-primary-glow)', color: 'var(--color-primary)', padding: '4px 8px', borderRadius: '4px' }}>
                    Selected Slot
                  </span>
                  <h4 style={{ margin: '8px 0 0', fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                    {selectedBooking.venue?.name}
                  </h4>
                  <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {new Date(selectedBooking.date).toLocaleDateString(undefined, { dateStyle: 'medium' })} @ {selectedBooking.timeSlot}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedBooking(null)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '11px', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Change
                </button>
              </div>

              {/* Form Content */}
              <form
                onSubmit={handleSubmit}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-2xl)',
                  padding: '40px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '24px'
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    Match Matchmaker Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Saturday Night Smash Match"
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-default)',
                      padding: '16px',
                      borderRadius: 'var(--radius-lg)',
                      color: 'var(--text-primary)',
                      fontWeight: 700,
                    }}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    Event Pitch / Rules / Skill Requirement
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Describe the match type (e.g. Beginners welcome, intermediate only, competitive practice session) or list any special equipment rules..."
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-default)',
                      padding: '16px',
                      borderRadius: 'var(--radius-lg)',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      resize: 'none',
                      lineHeight: 1.5,
                    }}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                      Max Player Count
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={20}
                      style={{
                        width: '100%',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-default)',
                        padding: '16px',
                        borderRadius: 'var(--radius-lg)',
                        color: 'var(--text-primary)',
                        fontWeight: 700,
                      }}
                      value={maxPlayers}
                      onChange={(e) => setMaxPlayers(parseInt(e.target.value) || 6)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                      Privacy Setting
                    </label>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button
                        type="button"
                        onClick={() => setIsPublic(true)}
                        style={{
                          flex: 1,
                          padding: '16px',
                          borderRadius: 'var(--radius-lg)',
                          border: isPublic ? '2px solid var(--color-primary)' : '1px solid var(--border-default)',
                          background: isPublic ? 'var(--color-primary-glow)' : 'transparent',
                          color: isPublic ? 'var(--color-primary)' : 'var(--text-muted)',
                          fontWeight: 800,
                          fontSize: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        <Globe size={16} /> PUBLIC
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPublic(false)}
                        style={{
                          flex: 1,
                          padding: '16px',
                          borderRadius: 'var(--radius-lg)',
                          border: !isPublic ? '2px solid var(--color-primary)' : '1px solid var(--border-default)',
                          background: !isPublic ? 'var(--color-primary-glow)' : 'transparent',
                          color: !isPublic ? 'var(--color-primary)' : 'var(--text-muted)',
                          fontWeight: 800,
                          fontSize: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        <Lock size={16} /> PRIVATE
                      </button>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ flex: 1, justifyContent: 'center', padding: '16px' }}
                    onClick={() => setSelectedBooking(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-primary"
                    style={{ flex: 1, justifyContent: 'center', padding: '16px' }}
                  >
                    {submitting ? 'Publishing Match...' : 'Publish Match Event'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
