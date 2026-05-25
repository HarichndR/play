'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Search, MapPin, Clock, Zap, Target, Trophy, CircleDot, History, XCircle, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import styles from './bookings.module.css';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

const SPORT_ICONS: Record<string, any> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Cancel states
  const [cancelTarget, setCancelTarget] = useState<any | null>(null);
  const [cancelType, setCancelType] = useState<'direct' | 'request'>('direct');
  const [cancelling, setCancelling] = useState(false);

  const fetchBookings = () => {
    api.get('/bookings/my').then((res) => {
      setBookings(res.data.bookings || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      if (cancelType === 'direct') {
        // Pending booking — cancel directly
        await api.post(`/bookings/${cancelTarget._id}/cancel`);
        toast.success('Booking cancelled successfully.');
      } else {
        // Confirmed booking — send cancel request to admin/host
        await api.post(`/bookings/${cancelTarget._id}/cancel-request`);
        toast.success('Cancellation request sent. The venue/host will review it shortly.');
      }
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to process cancellation.');
    } finally {
      setCancelling(false);
      setCancelTarget(null);
    }
  };

  const openCancel = (booking: any, type: 'direct' | 'request') => {
    setCancelType(type);
    setCancelTarget(booking);
  };

  return (
    <div className="page-layout">
      <div className="container" style={{ paddingTop: '80px', paddingBottom: '120px' }}>
        <header className={styles.header}>
          <h1 className={styles.title}>Match <span className="text-gradient">Schedule</span></h1>
          <p className={styles.subtitle}>History of your past and upcoming arena sessions</p>
        </header>

        {loading ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: '180px', borderRadius: '24px' }} />
            ))}
          </div>
        ) : bookings.length > 0 ? (
          <div className={styles.bookingGrid}>
            {bookings.map((booking, i) => {
              const SportIcon = SPORT_ICONS[booking.sport] || CircleDot;
              const isPending = booking.status === 'pending';
              const isPaidPending = isPending && booking.paymentStatus === 'paid';
              const isConfirmed = booking.status === 'confirmed';
              const isCancellable = isPending || isConfirmed;

              return (
                <motion.div
                  key={booking._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className={styles.bookingCard}
                >
                  <div className={styles.iconWrapper}>
                    <SportIcon size={40} strokeWidth={2.5} />
                  </div>

                  <div className={styles.content}>
                    <h3 className={styles.venueName}>{booking.venue?.name || 'Arena Session'}</h3>
                    <div className={styles.metaRow}>
                      <div className={styles.metaItem}>
                        <Calendar size={16} />
                        {new Date(booking.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                      </div>
                      <div className={styles.metaItem}>
                        <Clock size={16} />
                        {booking.startTime}{booking.endTime ? ` – ${booking.endTime}` : ''}
                      </div>
                      <div className={styles.metaItem}>
                        <MapPin size={16} />
                        {booking.venue?.location?.city || 'Pune'}
                      </div>
                    </div>
                  </div>

                  <div className={styles.statusSection}>
                    <div className="text-right">
                      <p className={styles.priceLabel}>Paid Amount</p>
                      <p className={styles.priceValue}>₹{booking.totalAmount}</p>
                    </div>
                    <span
                      className="badge"
                      style={{
                        background: booking.status === 'confirmed' ? 'rgba(21, 128, 61, 0.1)' : booking.status === 'cancelled' ? 'rgba(220,38,38,0.08)' : 'rgba(234, 179, 8, 0.1)',
                        color: booking.status === 'confirmed' ? '#16a34a' : booking.status === 'cancelled' ? '#dc2626' : 'var(--warning, #d97706)',
                        border: booking.status === 'confirmed' ? '1px solid rgba(21, 128, 61, 0.2)' : booking.status === 'cancelled' ? '1px solid rgba(220,38,38,0.2)' : '1px solid rgba(234, 179, 8, 0.2)',
                        padding: '6px 14px', fontWeight: 900, borderRadius: '9999px',
                        textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.08em', display: 'inline-block'
                      }}
                    >
                      {isPaidPending ? 'Awaiting Admin' : isPending ? 'Pending Payment' : booking.status}
                    </span>

                    {/* Cancel Actions */}
                    {isPending && (
                      <button
                        onClick={() => openCancel(booking, 'direct')}
                        style={{
                          marginTop: '10px', display: 'flex', alignItems: 'center', gap: '6px',
                          padding: '7px 14px', borderRadius: '999px', border: '1px solid rgba(220,38,38,0.3)',
                          background: 'rgba(220,38,38,0.06)', color: '#dc2626', cursor: 'pointer',
                          fontSize: '12px', fontWeight: 700, fontFamily: 'Inter, sans-serif',
                          transition: 'all 0.15s',
                        }}
                      >
                        <XCircle size={14} /> Cancel Booking
                      </button>
                    )}
                    {isConfirmed && (
                      <button
                        onClick={() => openCancel(booking, 'request')}
                        style={{
                          marginTop: '10px', display: 'flex', alignItems: 'center', gap: '6px',
                          padding: '7px 14px', borderRadius: '999px', border: '1px solid rgba(234,179,8,0.35)',
                          background: 'rgba(234,179,8,0.07)', color: '#b45309', cursor: 'pointer',
                          fontSize: '12px', fontWeight: 700, fontFamily: 'Inter, sans-serif',
                          transition: 'all 0.15s',
                        }}
                      >
                        <AlertCircle size={14} /> Request Cancellation
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={styles.emptyState}>
            <div className={styles.emptyIconWrapper}><History size={48} /></div>
            <h3 className="text-3xl font-black mb-2">No bookings yet</h3>
            <p className="text-on-surface-variant text-lg max-w-md mx-auto mb-10 font-medium">
              You haven't booked any arena sessions yet. Ready to start your streak?
            </p>
            <button className="btn btn-primary px-10 py-5 font-black flex items-center gap-2" onClick={() => window.location.href = '/venues'}>
              <Search size={22} /> DISCOVER ARENAS
            </button>
          </motion.div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!cancelTarget}
        title={cancelType === 'direct' ? 'Cancel Booking' : 'Request Cancellation'}
        message={
          cancelType === 'direct'
            ? `Cancel your booking at "${cancelTarget?.venue?.name}"? This action is immediate and cannot be undone.`
            : `Send a cancellation request to the venue/host for "${cancelTarget?.venue?.name}"? They will review and process your request.`
        }
        confirmLabel={cancelType === 'direct' ? 'Yes, Cancel Booking' : 'Send Request'}
        cancelLabel="Keep Booking"
        danger={cancelType === 'direct'}
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
