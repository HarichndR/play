'use client';
import { useState, useEffect, Suspense, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import styles from './booking.module.css';
import { motion, AnimatePresence } from 'framer-motion';

import { Check, Users, Clock, ArrowRight, ArrowLeft, CreditCard, Activity, Award, Trophy, Target, LayoutGrid, FileText } from 'lucide-react';

const STEP_ICONS = [LayoutGrid, Clock, FileText, CreditCard];

const SPORT_ICON: Record<string, any> = {
  pickleball: Activity,
  badminton: Award,
  box_cricket: Trophy,
  volleyball: Target,
};
const SPORT_RULES: Record<string, { maxPlayers: number; minHours: number; maxHours: number }> = {
  pickleball: { maxPlayers: 6, minHours: 1, maxHours: 4 },
  badminton: { maxPlayers: 6, minHours: 1, maxHours: 2 },
  box_cricket: { maxPlayers: 12, minHours: 1, maxHours: 6 },
  volleyball: { maxPlayers: 12, minHours: 1, maxHours: 3 },
};

function BookingContent() {
  const { venueId } = useParams<{ venueId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [venue, setVenue] = useState<any>(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [slots, setSlots] = useState<any[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState<any>(null);
  const [processing, setProcessing] = useState(false);

  const [form, setForm] = useState({
    courtId: searchParams.get('courtId') || '',
    sport: searchParams.get('sport') || '',
    date: new Date().toISOString().split('T')[0],
    selectedSlots: [] as string[],
    players: [] as { name: string; phone: string }[],
  });

  useEffect(() => {
    if (!user) { router.push('/auth/login'); return; }
    api.get(`/venues/${venueId}`).then(({ data }) => {
      setVenue(data.venue);
      if (data.venue.courts?.length > 0) {
        const matchingCourt = data.venue.courts.find((c: any) => c._id === form.courtId);
        if (matchingCourt) {
          setForm((f) => ({ ...f, sport: matchingCourt.sport }));
        } else if (!form.courtId) {
          const firstCourt = data.venue.courts[0];
          setForm((f) => ({ ...f, courtId: firstCourt._id, sport: firstCourt.sport }));
        }
      }
    }).catch(() => toast.error('Venue not found')).finally(() => setLoading(false));
  }, [venueId, user, router, form.courtId]);

  const fetchSlots = useCallback(async () => {
    if (!form.courtId || !form.date) return;
    setTimeout(() => setSlotsLoading(true), 0);
    try {
      const { data } = await api.get(`/venues/${venueId}/slots?date=${form.date}&courtId=${form.courtId}&sport=${form.sport}`);
      setSlots(data.slots || []);
    } catch {
      toast.error('Failed to load slots');
    } finally {
      setTimeout(() => setSlotsLoading(false), 0);
    }
  }, [form.courtId, form.date, form.sport, venueId]);

  useEffect(() => {
    if (step === 2) {
      setTimeout(() => {
        fetchSlots();
      }, 0);
    }
  }, [step, fetchSlots]);

  const selectedCourt = venue?.courts?.find((c: any) => c._id === form.courtId);
  const sportRules = SPORT_RULES[form.sport] || {};
  const duration = form.selectedSlots.length;
  const totalAmount = selectedCourt ? selectedCourt.pricePerHour * duration : 0;
  const startTime = form.selectedSlots[0] || '';
  const endTime = form.selectedSlots.length ? `${String(parseInt(form.selectedSlots[form.selectedSlots.length - 1].split(':')[0]) + 1).padStart(2, '0')}:00` : '';

  const toggleSlot = (slot: string) => {
    setForm((f) => {
      const existing = f.selectedSlots;
      if (existing.includes(slot)) {
        return { ...f, selectedSlots: existing.filter((s) => s !== slot) };
      }
      const newSlots = [...existing, slot].sort();
      for (let i = 1; i < newSlots.length; i++) {
        const prev = parseInt(newSlots[i - 1].split(':')[0]);
        const curr = parseInt(newSlots[i].split(':')[0]);
        if (curr - prev !== 1) { toast.error('Please select contiguous time slots'); return f; }
      }
      if (newSlots.length > sportRules.maxHours) {
        toast.error(`Max ${sportRules.maxHours} hours for ${form.sport}`);
        return f;
      }
      return { ...f, selectedSlots: newSlots };
    });
  };

  const handleCreateBooking = async () => {
    if (!form.selectedSlots.length) { toast.error('Select at least one time slot'); return; }
    setProcessing(true);
    try {
      const { data } = await api.post('/bookings', {
        venueId,
        courtId: form.courtId,
        sport: form.sport,
        date: form.date,
        startTime,
        endTime,
        duration,
        players: form.players,
      });
      setBooking(data);
      setStep(4);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleRazorpay = async () => {
    if (!booking?.razorpay) return;
    const { orderId, amount, currency, keyId } = booking.razorpay;

    // Handle Mock Payment in Dev
    if (orderId.startsWith('order_mock_')) {
      setProcessing(true);
      toast('Processing mock payment...');
      setTimeout(async () => {
        try {
          await api.post('/bookings/verify-payment', {
            razorpay_order_id: orderId,
            razorpay_payment_id: `pay_mock_${Date.now()}`,
            razorpay_signature: 'mock_signature',
            bookingId: booking.booking._id,
          });
          toast.success('Payment received! Awaiting admin confirmation.');
          router.push('/profile');
        } catch {
          toast.error('Mock payment verification failed');
          setProcessing(false);
        }
      }, 1500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    document.body.appendChild(script);
    script.onload = () => {
      const rzp = new (window as any).Razorpay({
        key: keyId,
        amount,
        currency,
        order_id: orderId,
        name: 'Playo',
        description: `${(form.sport || '').replace('_', ' ')} booking at ${venue?.name}`,
        theme: { color: '#00E5A0' },
        handler: async (response: any) => {
          try {
            await api.post('/bookings/verify-payment', {
              ...response,
              bookingId: booking.booking._id,
            });
            toast.success('Payment received! Awaiting admin confirmation.');
            router.push('/profile');
          } catch {
            toast.error('Payment verification failed');
          }
        },
        prefill: { name: user?.name, email: user?.email },
        modal: { ondismiss: () => toast('Payment cancelled') },
      });
      rzp.open();
    };
  };

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '100px' }}>
        <div className="skeleton" style={{ height: '300px', borderRadius: 'var(--radius-xl)' }} />
      </div>
    );
  }

  const steps = ['Select Court', 'Pick Slot', 'Review', 'Payment'];

  return (
    <div className="container" style={{ paddingTop: '64px', paddingBottom: '100px', maxWidth: '900px' }}>
      <div className={styles.steps}>
        {steps.map((label, i) => {
          const StepIcon = STEP_ICONS[i];
          return (
            <div key={label} className={`${styles.stepItem} ${step === i + 1 ? styles.stepActive : ''} ${step > i + 1 ? styles.stepDone : ''}`}>
              <div className={styles.stepCircle}>
                {step > i + 1 ? <Check size={18} /> : <StepIcon size={18} />}
              </div>
              <span className={styles.stepLabel}>{label}</span>
              {i < 3 && <div className={styles.stepLine} />}
            </div>
          );
        })}
      </div>

      <motion.div
        layout
        className={styles.card}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className={styles.stepTitle}>Select Your Court</h2>
              <p className={styles.stepSubtitle}>Choose a court at {venue?.name} to view available times.</p>

              <div className={styles.courtList}>
                {venue?.courts?.map((court: any) => {
                  const SportIcon = SPORT_ICON[court.sport] || Target;
                  return (
                    <label key={court._id} className={`${styles.courtOption} ${form.courtId === court._id ? styles.courtOptionSelected : ''}`}>
                      <input
                        type="radio"
                        name="court"
                        checked={form.courtId === court._id}
                        onChange={() => setForm((f) => ({ ...f, courtId: court._id, sport: court.sport, selectedSlots: [] }))}
                        className="hidden"
                      />
                      <div className={styles.courtOptionHeader}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className={styles.courtOptionName}>{court.name}</span>
                          <span className="text-primary text-xs font-black uppercase tracking-widest" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <SportIcon size={14} /> {court.sport.replace('_', ' ')}
                          </span>
                        </div>
                        <div className={styles.courtOptionPrice}>₹{court.pricePerHour}/hr</div>
                      </div>
                      <div className={styles.courtOptionMeta} style={{ display: 'flex', gap: '16px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Users size={14} className="text-secondary" /> {court.maxPlayers} Max</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={14} className="text-secondary" /> {SPORT_RULES[court.sport]?.minHours}h Min</span>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="mt-8">
                <label className="text-xs font-black uppercase tracking-widest text-on-surface-variant block mb-2">Booking Date</label>
                <input
                  type="date"
                  className="input w-full"
                  value={form.date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value, selectedSlots: [] }))}
                />
              </div>

              <button className="btn btn-primary mt-10 w-full py-4 text-lg" disabled={!form.courtId} onClick={() => setStep(2)}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  Check Availability <ArrowRight size={18} />
                </span>
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className={styles.stepTitle}>Pick a Time Slot</h2>
              <p className={styles.stepSubtitle}>{selectedCourt?.name} · {new Date(form.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</p>

              {slotsLoading ? (
                <div className={styles.slotGrid}>
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="skeleton" style={{ height: '64px', borderRadius: 'var(--radius-lg)' }} />
                  ))}
                </div>
              ) : (
                <div className={styles.slotGrid}>
                  {slots.map((slot) => (
                    <button
                      key={slot.start}
                      disabled={!slot.available}
                      className={`${styles.slotBtn} ${form.selectedSlots.includes(slot.start) ? styles.slotSelected : ''} ${!slot.available ? styles.slotBooked : ''}`}
                      onClick={() => toggleSlot(slot.start)}
                    >
                      {slot.start}
                      {!slot.available && <span className={styles.slotBookedLabel}>Taken</span>}
                    </button>
                  ))}
                </div>
              )}

              {form.selectedSlots.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={styles.slotSummary}>
                  <div className="flex flex-col">
                    <span className="text-xs font-black uppercase tracking-widest opacity-70">Duration</span>
                    <span>{startTime} – {endTime} ({duration} hr{duration > 1 ? 's' : ''})</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black uppercase tracking-widest opacity-70">Subtotal</span>
                    <div className={styles.slotPrice}>₹{totalAmount}</div>
                  </div>
                </motion.div>
              )}

              <div className={styles.stepActions}>
                <button className="btn btn-ghost" onClick={() => setStep(1)}>Back</button>
                <button className="btn btn-primary px-10" disabled={form.selectedSlots.length === 0} onClick={() => setStep(3)}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    Review Booking <ArrowRight size={18} />
                  </span>
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className={styles.stepTitle}>Booking Summary</h2>
              <div className={styles.summary}>
                <div className={styles.summaryRow}><span>Venue</span><strong>{venue?.name}</strong></div>
                <div className={styles.summaryRow}><span>Court</span><strong>{selectedCourt?.name}</strong></div>
                <div className={styles.summaryRow}>
                  <span>Sport</span>
                  <strong>
                    {(() => {
                      const SportIcon = SPORT_ICON[form.sport] || Target;
                      return (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                          <SportIcon size={14} /> {(form.sport || '').replace('_', ' ')}
                        </span>
                      );
                    })()}
                  </strong>
                </div>
                <div className={styles.summaryRow}><span>Date & Time</span><strong>{form.date} @ {startTime}</strong></div>
                <div className={styles.summaryRow}><span>Duration</span><strong>{duration} Hour{duration > 1 ? 's' : ''}</strong></div>
                <div className={`${styles.summaryRow} ${styles.summaryTotal}`}><span>Amount to Pay</span><strong>₹{totalAmount}</strong></div>
              </div>

              <div className={styles.stepActions}>
                <button className="btn btn-ghost" onClick={() => setStep(2)}>Back</button>
                <button className="btn btn-primary px-10" onClick={handleCreateBooking} disabled={processing}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {processing ? 'Creating Order...' : 'Confirm & Pay'} <ArrowRight size={18} />
                  </span>
                </button>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={styles.paymentStep}
            >
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                <CreditCard size={48} className="text-primary" />
              </div>
              <h2 className={styles.stepTitle}>Confirm Payment</h2>
              <p className={styles.stepSubtitle}>Secure your slot before it expires in 10 minutes.</p>

              <div className={styles.summary}>
                <div className={styles.summaryRow}><span>Sport</span><strong>{(form.sport || '').replace('_', ' ')}</strong></div>
                <div className={styles.summaryRow}><span>Total Amount</span><strong className="text-primary">₹{totalAmount}</strong></div>
              </div>

              <button className="btn btn-primary w-full py-5 text-xl font-black" onClick={handleRazorpay}>
                PAY ₹{totalAmount} NOW
              </button>
              <p className="text-xs text-on-surface-variant mt-4 opacity-70">Locked & Secured by Razorpay Payment Gateway</p>

              {booking?.booking?.inviteCode && (
                <div className={styles.inviteBox}>
                  <p className="text-xs font-black uppercase tracking-widest mb-2">Your Invite Code</p>
                  <div className={styles.inviteCode}>{booking.booking.inviteCode}</div>
                  <p className="text-sm opacity-70">Share this with friends to join your match!</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<div style={{ paddingTop: '100px', textAlign: 'center' }}>Loading...</div>}>
      <BookingContent />
    </Suspense>
  );
}
