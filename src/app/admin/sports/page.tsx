'use client';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft,
  Trophy, 
  Plus, 
  Edit3, 
  Trash2, 
  X,
  Target,
  Clock,
  Users,
  Check,
  ChevronRight,
  Search
} from 'lucide-react';
import styles from '../admin.module.css';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface Sport {
  _id: string;
  id: string;
  name: string;
  emoji: string;
  description?: string;
  image?: string;
  coverImage?: string;
  minPlayers: number;
  maxPlayers: number;
  minDuration: number;
  maxDuration: number;
  courtType: 'indoor' | 'outdoor' | 'both';
  accentColor: string;
  isActive: boolean;
  order: number;
}

export default function AdminSportsPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();
  const [sports, setSports] = useState<Sport[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSport, setEditingSport] = useState<Sport | null>(null);
  
  const initialFormData = {
    id: '',
    name: '',
    emoji: '🏅',
    description: '',
    image: '',
    coverImage: '',
    minPlayers: 2,
    maxPlayers: 6,
    minDuration: 1,
    maxDuration: 4,
    courtType: 'both' as 'indoor' | 'outdoor' | 'both',
    accentColor: 'var(--color-primary)',
    isActive: true,
    order: 1
  };

  const [formData, setFormData] = useState(initialFormData);
  const [confirmDeleteSport, setConfirmDeleteSport] = useState<Sport | null>(null);

  const fetchSports = useCallback(async () => {
    try {
      const { data } = await api.get('/sports?all=true');
      setSports(data.sports || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load sports');
    } finally {
      setTimeout(() => setLoading(false), 0);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.replace('/');
      return;
    }
    const t = setTimeout(() => {
      fetchSports();
    }, 0);
    return () => clearTimeout(t);
  }, [authLoading, isAdmin, router, fetchSports]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.id) {
      toast.error('Name and Unique ID are mandatory');
      return;
    }

    try {
      if (editingSport) {
        await api.put(`/sports/${editingSport.id}`, formData);
        toast.success('Sport updated successfully');
      } else {
        await api.post('/sports', formData);
        toast.success('Sport added successfully');
      }
      setIsModalOpen(false);
      setEditingSport(null);
      setFormData(initialFormData);
      fetchSports();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save sport');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/sports/${id}`);
      toast.success('Sport deactivated');
      fetchSports();
    } catch (err) {
      toast.error('Failed to delete sport');
    } finally { setConfirmDeleteSport(null); }
  };

  const openEditModal = (sport: Sport) => {
    setEditingSport(sport);
    setFormData({
      id: sport.id,
      name: sport.name,
      emoji: sport.emoji,
      description: sport.description || '',
      image: sport.image || '',
      coverImage: sport.coverImage || '',
      minPlayers: sport.minPlayers,
      maxPlayers: sport.maxPlayers,
      minDuration: sport.minDuration,
      maxDuration: sport.maxDuration,
      courtType: sport.courtType,
      accentColor: sport.accentColor,
      isActive: sport.isActive,
      order: sport.order
    });
    setIsModalOpen(true);
  };

  const filteredSports = sports.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.id.toLowerCase().includes(search.toLowerCase())
  );

  if (authLoading || loading) {
    return (
      <div style={{ padding: '32px' }}>
        <div className={styles.skeleton} style={{ height: '200px', borderRadius: '16px', marginBottom: '24px' }} />
        <div className={styles.skeleton} style={{ height: '400px', borderRadius: '16px' }} />
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 32px 120px' }}>
      <div className={styles.pageHeaderRow} style={{ marginBottom: '32px' }}>
        <div>
          <h1 className={styles.pageTitle}>Sport Manager</h1>
          <p className={styles.pageSubtitle}>Define the disciplines and rules of your sports ecosystem.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className={styles.btnGhost} onClick={() => router.back()}>
            <ArrowLeft size={16} /> Back
          </button>
          <button 
            onClick={() => {
              setEditingSport(null);
              setFormData(initialFormData);
              setIsModalOpen(true);
            }}
            className={styles.btnPrimary}
          >
            <Plus size={20} /> New Discipline
          </button>
        </div>
      </div>

      <div className={styles.searchContainer} style={{ marginBottom: '32px' }}>
        <span className={styles.searchIcon} style={{ display: 'flex', alignItems: 'center' }}><Search size={16} className="text-secondary" /></span>
        <input 
          type="text" 
          placeholder="Filter sports by name or identifier..." 
          className={styles.searchInput}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className={styles.section}>
        <div className={styles.tableHeader} style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1.5fr 1fr 1fr 1fr', gap: '24px', padding: '12px 24px', background: 'var(--bg-surface)', borderBottom: '1px solid #c2c6d8' }}>
          {['Discipline', 'Identifier', 'Rules', 'Court', 'Status', 'Actions'].map((h, i) => (
            <div key={h} style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', textAlign: i === 5 ? 'right' : 'left' }}>{h}</div>
          ))}
        </div>
        
        <div>
          {filteredSports.map((sport) => (
            <div key={sport._id} className={styles.tableRow} style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1.5fr 1fr 1fr 1fr', gap: '24px', padding: '20px 24px', alignItems: 'center', borderBottom: '1px solid rgba(194,198,216,0.4)' }}>
              {/* Discipline Info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: sport.accentColor + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', border: `1px solid ${sport.accentColor}30` }}>
                  {sport.emoji}
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-primary)', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>{sport.name}</p>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif', marginTop: '2px' }}>{sport.description?.slice(0, 45)}...</p>
                </div>
              </div>

              {/* Identifier */}
              <div style={{ fontFamily: 'monospace', fontSize: '13px', color: 'var(--color-primary)', fontWeight: 600, background: 'var(--border-default)', padding: '4px 8px', borderRadius: '4px', display: 'inline-block', width: 'fit-content' }}>
                {sport.id}
              </div>

              {/* Rules */}
              <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Users size={12} className="text-muted" /> {sport.minPlayers}-{sport.maxPlayers}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                  <Clock size={12} className="text-muted" /> {sport.minDuration}-{sport.maxDuration}h
                </div>
              </div>

              {/* Court */}
              <div style={{ textTransform: 'capitalize', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
                {sport.courtType}
              </div>

              {/* Status */}
              <div>
                <span className={`${styles.statusBadge} ${sport.isActive ? styles.statusConfirmed : styles.statusCancelled}`}>
                  {sport.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button onClick={() => openEditModal(sport)} className={styles.actionBtn} title="Edit Configuration" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Edit3 size={14} />
                </button>
                <button onClick={() => setConfirmDeleteSport(sport)} className={`${styles.actionBtn} ${styles.actionBtnDanger}`} title="Deactivate" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
          {filteredSports.length === 0 && (
            <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><Trophy size={48} className="text-secondary" /></div>
              <p style={{ fontSize: '18px', fontWeight: 600 }}>No disciplines found.</p>
              <p style={{ fontSize: '14px', marginTop: '4px' }}>Add your first sport using the button above.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modern Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'rgba(17, 28, 45, 0.7)', backdropFilter: 'blur(8px)' }} onClick={() => setIsModalOpen(false)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              style={{ background: 'var(--bg-card)', borderRadius: '24px', width: '100%', maxWidth: '640px', overflow: 'hidden', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '24px 32px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface)' }}>
                <div>
                  <h2 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    {editingSport ? 'Edit Discipline' : 'New Discipline'}
                  </h2>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px', fontFamily: 'Inter, sans-serif', fontWeight: 500 }}>CONFIG-ID: {formData.id || 'NEW'}</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} style={{ background: 'var(--border-default)', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} style={{ padding: '32px', maxHeight: '70vh', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Display Name</label>
                    <input 
                      type="text" 
                      className={styles.formInput}
                      placeholder="e.g. Pickleball"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      required
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Unique ID (slug)</label>
                    <input 
                      type="text" 
                      className={styles.formInput}
                      placeholder="e.g. pickleball"
                      value={formData.id}
                      onChange={(e) => setFormData({...formData, id: e.target.value.toLowerCase().replace(/\s+/g, '_')})}
                      disabled={!!editingSport}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '20px', marginBottom: '24px' }}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Emoji</label>
                    <input 
                      type="text" 
                      className={styles.formInput}
                      style={{ textAlign: 'center', fontSize: '20px' }}
                      value={formData.emoji}
                      onChange={(e) => setFormData({...formData, emoji: e.target.value})}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Theme Accent Color</label>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <input 
                        type="color" 
                        style={{ width: '45px', height: '45px', padding: 0, border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer' }}
                        value={formData.accentColor}
                        onChange={(e) => setFormData({...formData, accentColor: e.target.value})}
                      />
                      <input 
                        type="text"
                        className={styles.formInput}
                        value={formData.accentColor}
                        onChange={(e) => setFormData({...formData, accentColor: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className={styles.formGroup} style={{ marginBottom: '24px' }}>
                  <label className={styles.formLabel}>Description</label>
                  <textarea 
                    className={styles.formInput}
                    style={{ minHeight: '80px', resize: 'vertical' }}
                    placeholder="Short summary of the sport..."
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                  {[
                    { label: 'Min Plr', key: 'minPlayers' },
                    { label: 'Max Plr', key: 'maxPlayers' },
                    { label: 'Min Dur', key: 'minDuration' },
                    { label: 'Max Dur', key: 'maxDuration' },
                  ].map(f => (
                    <div key={f.key} className={styles.formGroup}>
                      <label className={styles.formLabel}>{f.label}</label>
                      <input 
                        type="number" 
                        className={styles.formInput}
                        value={(formData as any)[f.key]}
                        onChange={e => setFormData({...formData, [f.key]: parseInt(e.target.value)})}
                      />
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '20px', marginBottom: '32px' }}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Court Availability</label>
                    <select 
                      className={styles.formSelect}
                      value={formData.courtType}
                      onChange={e => setFormData({...formData, courtType: e.target.value as any})}
                    >
                      <option value="indoor">Indoor Only</option>
                      <option value="outdoor">Outdoor Only</option>
                      <option value="both">Both Types</option>
                    </select>
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Sort Order</label>
                    <input 
                      type="number" 
                      className={styles.formInput}
                      value={formData.order}
                      onChange={e => setFormData({...formData, order: parseInt(e.target.value)})}
                    />
                  </div>
                </div>

                <div style={{ background: 'var(--bg-surface)', padding: '16px', borderRadius: '12px', border: '1px solid #e7eeff', marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input 
                    type="checkbox" 
                    id="isActive"
                    style={{ width: '20px', height: '20px', accentColor: 'var(--color-primary)' }}
                    checked={formData.isActive}
                    onChange={e => setFormData({...formData, isActive: e.target.checked})}
                  />
                  <label htmlFor="isActive" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', cursor: 'pointer' }}>Visible to users on platform</label>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button type="button" onClick={() => setIsModalOpen(false)} className={styles.btnGhost} style={{ flex: 1, justifyContent: 'center' }}>Discard</button>
                  <button type="submit" className={styles.btnPrimary} style={{ flex: 2, justifyContent: 'center' }}>
                    {editingSport ? 'Save Configuration' : 'Deploy Sport'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!confirmDeleteSport}
        title="Deactivate Sport"
        message={`Are you sure you want to deactivate "${confirmDeleteSport?.name}"? It will be hidden from all users.`}
        confirmLabel="Deactivate"
        danger
        onConfirm={() => confirmDeleteSport && handleDelete(confirmDeleteSport.id)}
        onCancel={() => setConfirmDeleteSport(null)}
      />
    </div>
  );
}
