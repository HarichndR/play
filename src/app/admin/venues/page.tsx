'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import styles from '../admin.module.css';
import { MapPin, Plus, Search, Star, Edit, Trash2, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

export default function AdminVenuesPage() {
  const [venues, setVenues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Edit modal state
  const [editingVenue, setEditingVenue] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ name: '', address: '', description: '', pricePerHour: '' });
  const [savingVenue, setSavingVenue] = useState(false);

  // Confirm delete state
  const [confirmDeleteVenue, setConfirmDeleteVenue] = useState<any | null>(null);

  const fetchVenues = () => {
    api.get('/venues?limit=100').then(({ data }) => {
      setVenues(data.venues || []);
      setLoading(false);
    });
  };

  useEffect(() => { fetchVenues(); }, []);

  const openEdit = (v: any) => {
    setEditingVenue(v);
    setEditForm({
      name: v.name || '',
      address: v.location?.address || '',
      description: v.description || '',
      pricePerHour: v.pricePerHour?.toString() || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVenue) return;
    setSavingVenue(true);
    try {
      await api.put(`/venues/${editingVenue._id}`, {
        name: editForm.name,
        description: editForm.description,
        location: { ...editingVenue.location, address: editForm.address },
        pricePerHour: editForm.pricePerHour ? parseFloat(editForm.pricePerHour) : undefined,
      });
      toast.success('Venue updated successfully');
      setEditingVenue(null);
      fetchVenues();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update venue');
    } finally {
      setSavingVenue(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/venues/${id}`);
      toast.success('Venue deactivated');
      fetchVenues();
    } catch {
      toast.error('Failed to deactivate venue');
    } finally {
      setConfirmDeleteVenue(null);
    }
  };

  const filteredVenues = venues.filter(v =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.location?.city?.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ padding: '32px 32px 120px' }}>
      {/* Header */}
      <div className={styles.pageHeaderRow} style={{ marginBottom: '32px' }}>
        <div>
          <h1 className={styles.pageTitle}>Arena Manager</h1>
          <p className={styles.pageSubtitle}>Manage physical venues, configurations, and administrative details.</p>
        </div>
        <Link href="/admin/venues/new" className={styles.btnPrimary} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Plus size={16} /> Propose New Arena
        </Link>
      </div>

      {/* Search */}
      <div className={styles.searchContainer}>
        <span className={styles.searchIcon} style={{ display: 'flex', alignItems: 'center' }}><Search size={18} className="text-secondary" /></span>
        <input
          type="text"
          placeholder="Filter arenas by name, city or address..."
          className={styles.searchInput}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Desktop Table */}
      <div className={styles.section} style={{ display: 'none' }} id="venues-desktop">
        <div style={{ display: 'grid', gridTemplateColumns: '3fr 1.5fr 2fr 1fr 1fr', gap: '24px', padding: '12px 24px', background: 'var(--bg-surface)', borderBottom: '1px solid #c2c6d8' }}>
          {['Venue Info', 'City', 'Sports Supported', 'Rating', 'Actions'].map((h, i) => (
            <div key={h} style={{ fontSize: '12px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', textAlign: i === 4 ? 'right' : 'left' }}>{h}</div>
          ))}
        </div>
        <div>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={styles.skeleton} style={{ height: '80px', margin: '12px 24px', borderRadius: '8px' }} />
            ))
          ) : filteredVenues.map((v) => (
            <div key={v._id} className={styles.tableRow} style={{ display: 'grid', gridTemplateColumns: '3fr 1.5fr 2fr 1fr 1fr', gap: '24px', padding: '16px 24px', alignItems: 'center', borderBottom: '1px solid rgba(194,198,216,0.4)', cursor: 'default' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div className={styles.venueThumb}>
                  {v.images?.[0] && <img src={v.images[0]} alt={v.name} />}
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-primary)', lineHeight: 1.3, fontFamily: 'Plus Jakarta Sans, sans-serif' }}>{v.name}</p>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'Inter, sans-serif' }}>
                    <MapPin size={12} /> {v.location?.address?.slice(0, 35)}
                  </p>
                </div>
              </div>
              <div style={{ fontFamily: 'Inter, sans-serif', color: 'var(--text-primary)' }}>{v.location?.city?.name || '–'}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {v.sports?.map((s: string) => (
                  <span key={s} className={styles.sportChip}>{s.replace(/_/g, ' ')}</span>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--warning-dark, #956a00)', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>
                <Star size={14} fill="currentColor" className="text-warning" /> {v.rating?.toFixed(1) || '–'}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button onClick={() => openEdit(v)} className={styles.actionBtn} title="Edit" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Edit size={14} />
                </button>
                <button onClick={() => setConfirmDeleteVenue(v)} className={`${styles.actionBtn} ${styles.actionBtnDanger}`} title="Delete" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
          {!loading && filteredVenues.length === 0 && (
            <div style={{ textAlign: 'center', padding: '64px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>No venues found.</div>
          )}
        </div>
      </div>

      {/* Mobile Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} id="venues-mobile">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className={styles.skeleton} style={{ height: '140px', borderRadius: '12px' }} />
          ))
        ) : filteredVenues.map((v) => (
          <div key={v._id} className={styles.section} style={{ padding: 0 }}>
            <div style={{ display: 'flex', gap: '16px', padding: '16px' }}>
              <div className={styles.venueThumb} style={{ width: '80px', height: '80px', flexShrink: 0 }}>
                {v.images?.[0] && <img src={v.images[0]} alt={v.name} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ fontWeight: 700, fontSize: '18px', color: 'var(--text-primary)', fontFamily: 'Plus Jakarta Sans, sans-serif', lineHeight: 1.2 }}>{v.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--warning-dark, #956a00)', fontWeight: 600, fontSize: '12px', background: 'var(--warning-soft, #ffdea8)', padding: '2px 8px', borderRadius: '4px', flexShrink: 0, marginLeft: '8px' }}>
                    <Star size={12} fill="currentColor" className="text-warning" /> {v.rating?.toFixed(1) || '–'}
                  </div>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'Inter, sans-serif' }}>
                  <MapPin size={12} /> {v.location?.address?.slice(0, 40)}, {v.location?.city?.name}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '10px' }}>
                  {v.sports?.map((s: string) => (
                    <span key={s} className={styles.sportChip}>{s.replace(/_/g, ' ')}</span>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', padding: '12px 16px', borderTop: '1px solid #c2c6d8' }}>
              <button onClick={() => openEdit(v)} className={styles.btnOutline} style={{ flex: 1, justifyContent: 'center', padding: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Edit size={14} /> Edit
              </button>
              <button onClick={() => setConfirmDeleteVenue(v)} style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid #ba1a1a', color: 'var(--color-danger)', background: 'transparent', cursor: 'pointer', fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </div>
        ))}
        {!loading && filteredVenues.length === 0 && (
          <div style={{ textAlign: 'center', padding: '64px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>No venues matching your search.</div>
        )}
      </div>

      <style>{`
        @media(min-width:768px){
          #venues-desktop { display: block !important; }
          #venues-mobile { display: none !important; }
        }
      `}</style>

      {/* Edit Venue Modal */}
      <AnimatePresence>
        {editingVenue && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }} onClick={() => setEditingVenue(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              style={{ background: 'var(--bg-card)', borderRadius: '20px', width: '100%', maxWidth: '560px', overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.2)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface)' }}>
                <div>
                  <h2 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Edit Venue</h2>
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', color: 'var(--text-secondary)', margin: '2px 0 0' }}>{editingVenue.name}</p>
                </div>
                <button onClick={() => setEditingVenue(null)} style={{ background: 'var(--border-default)', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSaveEdit} style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Venue Name</label>
                  <input type="text" required className={styles.formInput} value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Address</label>
                  <input type="text" className={styles.formInput} value={editForm.address} onChange={e => setEditForm({ ...editForm, address: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Description</label>
                  <textarea className={styles.formInput} style={{ minHeight: '80px', resize: 'vertical' }} value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Base Price / Hour (₹)</label>
                  <input type="number" min="0" className={styles.formInput} value={editForm.pricePerHour} onChange={e => setEditForm({ ...editForm, pricePerHour: e.target.value })} />
                </div>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setEditingVenue(null)} className={styles.btnGhost}>Cancel</button>
                  <button type="submit" className={styles.btnPrimary} disabled={savingVenue} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Check size={16} /> {savingVenue ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!confirmDeleteVenue}
        title="Deactivate Venue"
        message={`Are you sure you want to deactivate "${confirmDeleteVenue?.name}"? It will no longer be visible to users.`}
        confirmLabel="Deactivate"
        danger
        onConfirm={() => confirmDeleteVenue && handleDelete(confirmDeleteVenue._id)}
        onCancel={() => setConfirmDeleteVenue(null)}
      />
    </div>
  );
}
