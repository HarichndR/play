'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import styles from '../admin.module.css';
import { Calendar, Download, Search, Check, CreditCard, ChevronLeft, ChevronRight, X, Plus, Edit, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

const STATUS_FILTERS = ['All Statuses', 'confirmed', 'pending', 'completed', 'cancelled'];

export default function AdminBookingsPage() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 15;

  // Manual Booking modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [venues, setVenues] = useState<any[]>([]);
  const [athletes, setAthletes] = useState<any[]>([]);
  
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [selectedCourtId, setSelectedCourtId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedSport, setSelectedSport] = useState('pickleball');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSlot, setSelectedSlot] = useState('09:00');
  const [manualPrice, setManualPrice] = useState(500);
  const [manualPayStatus, setManualPayStatus] = useState('paid');
  const [manualBookStatus, setManualBookStatus] = useState('confirmed');
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Edit booking modal
  const [editBooking, setEditBooking] = useState<any | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editSlot, setEditSlot] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editPayStatus, setEditPayStatus] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Confirm delete
  const [confirmDeleteBooking, setConfirmDeleteBooking] = useState<any | null>(null);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace('/');
  }, [loading, user, isAdmin, router]);

  const fetchBookings = useCallback(async () => {
    setTimeout(() => setLoadingData(true), 0);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: LIMIT.toString() });
      if (statusFilter) params.append('status', statusFilter);
      if (search) params.append('search', search);
      if (dateFilter) params.append('date', dateFilter);
      const { data } = await api.get(`/bookings?${params}`);
      setBookings(data.bookings || []);
      setTotal(data.total || 0);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setTimeout(() => setLoadingData(false), 0);
    }
  }, [page, statusFilter, search, dateFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    setTimeout(() => {
      fetchBookings();
    }, 0);
  }, [isAdmin, fetchBookings]);

  const fetchModalData = useCallback(async () => {
    try {
      const [venuesRes, usersRes] = await Promise.all([
        api.get('/venues'),
        api.get('/users?limit=1000')
      ]);
      setVenues(venuesRes.data.venues || []);
      setAthletes(usersRes.data.users || []);
      if (venuesRes.data.venues?.length > 0) {
        const firstVenue = venuesRes.data.venues[0];
        setSelectedVenueId(firstVenue._id);
        if (firstVenue.courts?.length > 0) {
          setSelectedCourtId(firstVenue.courts[0]._id);
          setSelectedSport(firstVenue.courts[0].sport);
          setManualPrice(firstVenue.courts[0].pricePerHour);
        }
      }
      if (usersRes.data.users?.length > 0) {
        setSelectedUserId(usersRes.data.users[0]._id);
      }
    } catch {
      toast.error('Failed to load operational data for manual scheduling');
    }
  }, []);

  useEffect(() => {
    if (!showAddModal) return;
    setTimeout(() => {
      fetchModalData();
    }, 0);
  }, [showAddModal, fetchModalData]);

  useEffect(() => {
    if (!selectedVenueId) return;
    const v = venues.find(venue => venue._id === selectedVenueId);
    setTimeout(() => {
      if (v && v.courts?.length > 0) {
        setSelectedCourtId(v.courts[0]._id);
        setSelectedSport(v.courts[0].sport);
        setManualPrice(v.courts[0].pricePerHour);
      } else {
        setSelectedCourtId('');
        setManualPrice(500);
      }
    }, 0);
  }, [selectedVenueId, venues]);

  useEffect(() => {
    if (!selectedVenueId || !selectedCourtId) return;
    const v = venues.find(venue => venue._id === selectedVenueId);
    const c = v?.courts?.find((court: any) => court._id === selectedCourtId);
    if (c) {
      setTimeout(() => {
        setSelectedSport(c.sport);
        setManualPrice(c.pricePerHour);
      }, 0);
    }
  }, [selectedCourtId, selectedVenueId, venues]);

  const handleCreateManualBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVenueId || !selectedCourtId || !selectedUserId || !bookingDate || !selectedSlot) {
      toast.error('Please fill in all booking details');
      return;
    }
    setSubmittingBooking(true);
    try {
      const hour = parseInt(selectedSlot.split(':')[0]);
      const endTime = `${String(hour + 1).padStart(2, '0')}:00`;

      await api.post('/bookings', {
        isAdminManual: true,
        venueId: selectedVenueId,
        courtId: selectedCourtId,
        sport: selectedSport,
        userId: selectedUserId,
        date: bookingDate,
        startTime: selectedSlot,
        endTime,
        duration: 1,
        paymentStatus: manualPayStatus,
        status: manualBookStatus,
      });

      toast.success('Manual booking recorded and event created successfully!');
      setShowAddModal(false);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Manual booking failed');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      await api.patch(`/bookings/${id}/confirm`);
      toast.success('Booking confirmed and event created successfully!');
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to approve booking');
    }
  };

  const handleTogglePayment = async (id: string, current: string) => {
    const nextStatus = current === 'paid' ? 'pending' : 'paid';
    try {
      await api.patch(`/bookings/${id}/payment`, { paymentStatus: nextStatus });
      toast.success(`Payment toggled to ${nextStatus.toUpperCase()}`);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update payment');
    }
  };

  const openEditBooking = (b: any) => {
    setEditBooking(b);
    setEditDate(b.date ? new Date(b.date).toISOString().split('T')[0] : '');
    setEditSlot(b.startTime || '');
    setEditStatus(b.status || 'pending');
    setEditPayStatus(b.paymentStatus || 'pending');
  };

  const handleSaveEditBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBooking) return;
    setSavingEdit(true);
    try {
      await api.patch(`/bookings/${editBooking._id}`, {
        date: editDate,
        startTime: editSlot,
        endTime: editSlot ? `${String(parseInt(editSlot.split(':')[0]) + 1).padStart(2, '0')}:00` : undefined,
        status: editStatus,
        paymentStatus: editPayStatus,
      });
      toast.success('Booking updated successfully');
      setEditBooking(null);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update booking');
    } finally { setSavingEdit(false); }
  };

  const handleDeleteBooking = async (id: string) => {
    try {
      await api.delete(`/bookings/${id}`);
      toast.success('Booking deleted');
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete booking');
    } finally { setConfirmDeleteBooking(null); }
  };

  const getStatusClass = (status: string) => {
    if (status === 'confirmed') return styles.badgeConfirmed;
    if (status === 'pending') return styles.badgePending;
    if (status === 'cancelled') return styles.badgeCancelled;
    return styles.badgeNeutral;
  };

  const getPaymentBadgeStyle = (status: string) => {
    if (status === 'paid') {
      return {
        background: 'rgba(21, 128, 61, 0.1)',
        color: '#16a34a',
        border: '1px solid rgba(21, 128, 61, 0.2)'
      };
    }
    if (status === 'pending') {
      return {
        background: 'rgba(234, 179, 8, 0.1)',
        color: 'var(--warning, #d97706)',
        border: '1px solid rgba(234, 179, 8, 0.2)'
      };
    }
    return {
      background: 'rgba(107, 114, 128, 0.1)',
      color: '#6b7280',
      border: '1px solid rgba(107, 114, 128, 0.2)'
    };
  };

  if (loading || loadingData) {
    return (
      <div style={{ padding: '32px' }}>
        <div className={styles.section}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={styles.skeleton} style={{ height: '60px', margin: '16px', borderRadius: '8px' }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 32px 120px' }}>
      {/* Header */}
      <div className={styles.pageHeaderRow} style={{ marginBottom: '32px' }}>
        <div>
          <h1 className={styles.pageTitle}>Administrative Logs</h1>
          <p className={styles.pageSubtitle}>Manage and monitor all platform booking transactions.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <label htmlFor="admin-date-filter" className={styles.btnGhost} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <Calendar size={16} />
            <span>{dateFilter ? new Date(dateFilter + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Select Date'}</span>
            <input
              id="admin-date-filter"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              style={{ width: '1px', height: '1px', opacity: 0, position: 'absolute', pointerEvents: 'none' }}
            />
          </label>
          {dateFilter && (
            <button
              onClick={() => { setDateFilter(''); setPage(1); }}
              className={styles.btnGhost}
              style={{ padding: '6px 12px', fontSize: '12px', minHeight: 'auto', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--color-danger)' }}
            >
              Clear
            </button>
          )}

          <button onClick={() => setShowAddModal(true)} className={styles.btnPrimary} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 20px', fontSize: '14px', fontWeight: 600 }}>
            <Plus size={16} /> Add Booking
          </button>
        </div>
      </div>

      {/* Filter Row */}
      <div className={styles.filterRow}>
        <div className={styles.searchContainer} style={{ marginBottom: 0, maxWidth: '480px' }}>
          <span className={styles.searchIcon} style={{ display: 'flex', alignItems: 'center' }}><Search size={18} className="text-secondary" /></span>
          <input
            type="text"
            placeholder="Search by Booking ID, Athlete, or Venue..."
            className={styles.searchInput}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className={styles.filterPills}>
          {STATUS_FILTERS.map((f) => {
            const val = f === 'All Statuses' ? '' : f;
            return (
              <button
                key={f}
                className={`${styles.filterPill} ${statusFilter === val ? styles.filterPillActive : ''}`}
                onClick={() => { setStatusFilter(val); setPage(1); }}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className={styles.section}>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Venue & Sport</th>
                <th>Athlete</th>
                <th>Date & Time</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
                <th style={{ textAlign: 'center' }}>Booking Status</th>
                <th style={{ textAlign: 'center' }}>Offline Payment</th>
                <th style={{ paddingRight: '24px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length > 0 ? bookings.map((b) => (
                <tr key={b._id} className={styles.tableRow}>
                  <td>
                    <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: 600 }}>
                      #{b._id.slice(-6).toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>{b.venue?.name || '–'}</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
                        {b.sport?.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className={styles.avatarCircle}>{b.bookedBy?.name?.charAt(0) || '?'}</div>
                      <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, color: 'var(--text-primary)' }}>{b.bookedBy?.name || '–'}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontFamily: 'Inter, sans-serif', color: 'var(--text-primary)' }}>
                        {b.date ? new Date(b.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '–'}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
                        {b.startTime || ''}{b.endTime ? ` - ${b.endTime}` : ''}
                      </span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, fontFamily: 'Inter, sans-serif', color: 'var(--text-primary)' }}>
                    ₹{b.totalAmount?.toLocaleString('en-IN')}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`${styles.badge} ${getStatusClass(b.status)}`}>{b.status?.toUpperCase()}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      onClick={() => handleTogglePayment(b._id, b.paymentStatus)}
                      style={{
                        ...getPaymentBadgeStyle(b.paymentStatus),
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '11px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        transition: 'transform 0.2s',
                      }}
                      className="hover:scale-105 active:scale-95"
                      title="Click to toggle Payment Status (Offline)"
                    >
                      <CreditCard size={12} />
                      <span>{b.paymentStatus?.toUpperCase() || 'PENDING'}</span>
                    </button>
                  </td>
                  <td style={{ paddingRight: '24px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                      {b.status === 'pending' && (
                        <button
                          onClick={() => handleConfirm(b._id)}
                          className={styles.btnPrimary}
                          style={{ padding: '6px 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px', borderRadius: 'var(--radius-md)' }}
                          title="Approve Booking Request"
                        >
                          <Check size={14} />
                          <span>Approve</span>
                        </button>
                      )}
                      <button
                        onClick={() => openEditBooking(b)}
                        className={styles.actionBtn}
                        title="Edit Booking"
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteBooking(b)}
                        className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                        title="Delete Booking"
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '64px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
                    No booking records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className={styles.pagination}>
          <span className={styles.paginationInfo}>
            Showing {Math.min((page - 1) * LIMIT + 1, total)}–{Math.min(page * LIMIT, total)} of {total} entries
          </span>
          <div className={styles.paginationBtns}>
            <button
              className={styles.paginationBtn}
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className={styles.paginationBtn}
              disabled={page * LIMIT >= total}
              onClick={() => setPage(p => p + 1)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Add Manual Booking Modal Overlay */}
      <AnimatePresence>
        {showAddModal && (
          <div className={styles.modalOverlay} onClick={() => setShowAddModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={styles.modalContent}
              style={{ maxWidth: '600px', width: '100%', position: 'relative' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <h3 className={styles.modalTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Plus size={20} style={{ color: 'var(--am-primary)' }} /> Add Manual Booking
                </h3>
                <button className={styles.modalCloseBtn} onClick={() => setShowAddModal(false)}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateManualBooking} className={styles.modalForm}>
                {/* Select Athlete / User */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Select Athlete</label>
                  <select
                    className={styles.formSelect}
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                  >
                    {athletes.map((u: any) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                  {/* Select Venue */}
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Select Arena / Venue</label>
                    <select
                      className={styles.formSelect}
                      value={selectedVenueId}
                      onChange={(e) => setSelectedVenueId(e.target.value)}
                    >
                      {venues.map((v: any) => (
                        <option key={v._id} value={v._id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Select Court */}
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Select Court</label>
                    <select
                      className={styles.formSelect}
                      value={selectedCourtId}
                      onChange={(e) => setSelectedCourtId(e.target.value)}
                    >
                      {venues.find(v => v._id === selectedVenueId)?.courts?.map((c: any) => (
                        <option key={c._id} value={c._id}>
                          {c.name} ({c.sport.replace('_', ' ').toUpperCase()})
                        </option>
                      )) || <option value="">No courts available</option>}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                  {/* Date selection */}
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Booking Date</label>
                    <input
                      type="date"
                      required
                      className={styles.formInput}
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                    />
                  </div>

                  {/* Time slot selection */}
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Start Time Slot</label>
                    <select
                      className={styles.formSelect}
                      value={selectedSlot}
                      onChange={(e) => setSelectedSlot(e.target.value)}
                    >
                      {Array.from({ length: 16 }, (_, i) => {
                        const hr = String(i + 6).padStart(2, '0');
                        return `${hr}:00`;
                      }).map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                  {/* Payment Status */}
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Payment Status</label>
                    <select
                      className={styles.formSelect}
                      value={manualPayStatus}
                      onChange={(e) => setManualPayStatus(e.target.value)}
                    >
                      <option value="paid">Paid</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>

                  {/* Booking Status */}
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Booking Status</label>
                    <select
                      className={styles.formSelect}
                      value={manualBookStatus}
                      onChange={(e) => setManualBookStatus(e.target.value)}
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>
                </div>

                <div className={styles.modalActions} style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className={styles.btnOutline} onClick={() => setShowAddModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className={styles.btnPrimary} disabled={submittingBooking}>
                    {submittingBooking ? 'Scheduling...' : 'Add Booking'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Booking Modal */}
      <AnimatePresence>
        {editBooking && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }} onClick={() => setEditBooking(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              style={{ background: 'var(--bg-card, #fff)', borderRadius: '20px', width: '100%', maxWidth: '480px', overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.2)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface)' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Edit Booking</h2>
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>#{editBooking._id.slice(-6).toUpperCase()} — {editBooking.venue?.name}</p>
                </div>
                <button onClick={() => setEditBooking(null)} style={{ background: 'var(--bg-main)', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSaveEditBooking} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Booking Date</label>
                    <input type="date" required className={styles.formInput} value={editDate} onChange={e => setEditDate(e.target.value)} />
                  </div>
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Start Time</label>
                    <select className={styles.formSelect} value={editSlot} onChange={e => setEditSlot(e.target.value)}>
                      {Array.from({ length: 16 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`).map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Booking Status</label>
                    <select className={styles.formSelect} value={editStatus} onChange={e => setEditStatus(e.target.value)}>
                      <option value="confirmed">Confirmed</option>
                      <option value="pending">Pending</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Payment Status</label>
                    <select className={styles.formSelect} value={editPayStatus} onChange={e => setEditPayStatus(e.target.value)}>
                      <option value="paid">Paid</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                  <button type="button" onClick={() => setEditBooking(null)} className={styles.btnGhost}>Cancel</button>
                  <button type="submit" className={styles.btnPrimary} disabled={savingEdit} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Check size={16} /> {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!confirmDeleteBooking}
        title="Delete Booking"
        message={`Permanently delete booking #${confirmDeleteBooking?._id?.slice(-6).toUpperCase()} for ${confirmDeleteBooking?.bookedBy?.name}? This cannot be undone.`}
        confirmLabel="Delete Booking"
        danger
        onConfirm={() => confirmDeleteBooking && handleDeleteBooking(confirmDeleteBooking._id)}
        onCancel={() => setConfirmDeleteBooking(null)}
      />
    </div>
  );
}
