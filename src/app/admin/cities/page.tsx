'use client';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '../admin.module.css';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { X, MapPin, Search, Map, Edit, Trash2, Check } from 'lucide-react';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface City {
  _id: string;
  name: string;
  image?: string;
  state?: string;
  country?: string;
  pincode?: string;
}

export default function AdminCitiesPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [citySearch, setCitySearch] = useState('');
  const [editingCity, setEditingCity] = useState<City | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', image: '', state: '', country: '', pincode: '' });
  const [confirmDelete, setConfirmDelete] = useState<City | null>(null);

  // Inline "Add New City" form state
  const [addForm, setAddForm] = useState({ name: '', state: '', image: '', status: 'active' });

  const fetchCities = useCallback(async () => {
    try {
      const { data } = await api.get('/cities');
      setCities(data.cities || []);
    } catch { toast.error('Failed to load cities'); }
    finally { setTimeout(() => setLoading(false), 0); }
  }, []);

  useEffect(() => {
    if (!authLoading && !isAdmin) { router.replace('/'); return; }
    const t = setTimeout(() => {
      fetchCities();
    }, 0);
    return () => clearTimeout(t);
  }, [authLoading, isAdmin, router, fetchCities]);

  const handleAddCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name) { toast.error('City name is required'); return; }
    try {
      await api.post('/cities', { name: addForm.name, state: addForm.state, image: addForm.image });
      toast.success('City added successfully');
      setAddForm({ name: '', state: '', image: '', status: 'active' });
      fetchCities();
    } catch { toast.error('Failed to add city'); }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCity) return;
    try {
      await api.put(`/cities/${editingCity._id}`, formData);
      toast.success('City updated');
      setShowEditModal(false);
      fetchCities();
    } catch { toast.error('Failed to update city'); }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/cities/${id}`);
      toast.success('City deleted');
      fetchCities();
    } catch { toast.error('Failed to delete city'); }
    finally { setConfirmDelete(null); }
  };

  const openEdit = (city: City) => {
    setEditingCity(city);
    setFormData({ name: city.name, image: city.image || '', state: city.state || '', country: city.country || '', pincode: city.pincode || '' });
    setShowEditModal(true);
  };

  const filteredCities = cities.filter(c =>
    c.name.toLowerCase().includes(citySearch.toLowerCase()) ||
    c.state?.toLowerCase().includes(citySearch.toLowerCase())
  );

  if (authLoading || loading) {
    return (
      <div style={{ padding: '32px' }}>
        <div className={styles.citiesGrid}>
          <div className={styles.skeleton} style={{ height: '400px', borderRadius: '12px' }} />
          <div className={styles.skeleton} style={{ height: '400px', borderRadius: '12px' }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 32px 120px' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 className={styles.pageTitle}>City Management</h1>
        <p className={styles.pageSubtitle}>Manage active operational cities and add new locations to the platform.</p>
      </div>

      <div className={styles.citiesGrid}>
        {/* LEFT: Add New City Form */}
        <div className={styles.section} style={{ padding: '24px' }}>
          <h2 className={styles.sectionTitle} style={{ marginBottom: '20px' }}>Add New City</h2>
          <form onSubmit={handleAddCity}>
            <div className={styles.formGroup}>
              <label className={styles.formLabel} htmlFor="city-name">City Name</label>
              <input
                id="city-name"
                type="text"
                placeholder="e.g. Mumbai"
                className={styles.formInput}
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel} htmlFor="city-state">State/Region</label>
              <input
                id="city-state"
                type="text"
                placeholder="e.g. Maharashtra"
                className={styles.formInput}
                value={addForm.state}
                onChange={(e) => setAddForm({ ...addForm, state: e.target.value })}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel} htmlFor="city-image">Image URL</label>
              <input
                id="city-image"
                type="url"
                placeholder="https://example.com/image.jpg"
                className={styles.formInput}
                value={addForm.image}
                onChange={(e) => setAddForm({ ...addForm, image: e.target.value })}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.formLabel} htmlFor="city-status">Initial Status</label>
              <select
                id="city-status"
                className={styles.formSelect}
                value={addForm.status}
                onChange={(e) => setAddForm({ ...addForm, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="coming_soon">Coming Soon</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <button type="submit" className={styles.btnPrimary} style={{ width: '100%', justifyContent: 'center', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={16} /> Add City
            </button>
          </form>
        </div>

        {/* RIGHT: Active Cities List */}
        <div className={styles.section}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid #c2c6d8', background: '#f9f9ff' }}>
            <h2 className={styles.sectionTitle}>Active Cities</h2>
            <div className={styles.searchContainer} style={{ marginBottom: 0, width: '220px' }}>
              <span className={styles.searchIcon} style={{ display: 'flex', alignItems: 'center' }}><Search size={16} className="text-secondary" /></span>
              <input
                type="text"
                placeholder="Search cities..."
                className={styles.searchInput}
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
              />
            </div>
          </div>

          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {filteredCities.length === 0 ? (
              <li style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>No cities found.</li>
            ) : filteredCities.map((city) => (
              <li key={city._id} className={styles.cityListItem}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div className={styles.cityThumb}>
                    {city.image
                      ? <img src={city.image} alt={city.name} />
                      : <div style={{ width: '100%', height: '100%', background: 'var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Map size={24} className="text-primary" /></div>
                    }
                  </div>
                  <div>
                    <h3 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{city.name}</h3>
                    <p style={{ fontSize: '14px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif', margin: '2px 0 0' }}>{city.state || city.country || 'India'}</p>
                  </div>
                </div>
                <div className={styles.cityItemActions}>
                  <button
                    className={styles.actionBtn}
                    title="Edit"
                    onClick={() => openEdit(city)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                    title="Delete"
                    onClick={() => setConfirmDelete(city)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderTop: '1px solid #c2c6d8', background: '#f9f9ff' }}>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>
              Showing {filteredCities.length} of {cities.length} cities
            </span>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {showEditModal && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'rgba(0,0,0,0.5)' }} onClick={() => setShowEditModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              style={{ background: 'var(--bg-card)', borderRadius: '16px', width: '100%', maxWidth: '520px', overflow: 'hidden', boxShadow: '0 24px 48px rgba(0,0,0,0.15)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid #c2c6d8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Edit City</h2>
                <button onClick={() => setShowEditModal(false)} className={styles.actionBtn}><X size={20} /></button>
              </div>
              <form onSubmit={handleEdit} style={{ padding: '24px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>City Name</label>
                  <input type="text" className={styles.formInput} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>State</label>
                  <input type="text" className={styles.formInput} value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Image URL</label>
                  <input type="url" className={styles.formInput} value={formData.image} onChange={(e) => setFormData({ ...formData, image: e.target.value })} />
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <button type="button" onClick={() => setShowEditModal(false)} className={styles.btnGhost} style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
                  <button type="submit" className={styles.btnPrimary} style={{ flex: 1, justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}><Check size={16} /> Update City</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        title="Delete City"
        message={`Are you sure you want to delete "${confirmDelete?.name}"? This action cannot be undone.`}
        confirmLabel="Delete City"
        danger
        onConfirm={() => confirmDelete && handleDelete(confirmDelete._id)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
