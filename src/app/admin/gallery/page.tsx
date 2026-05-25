'use client';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '../admin.module.css';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { X, Image as ImageIcon, Video, Plus, Trash2, Search, Filter, Play, Check, Link as LinkIcon, Calendar, Sparkles } from 'lucide-react';

interface GalleryItem {
  _id: string;
  title: string;
  description?: string;
  sport: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAt: string;
}

const STOCK_TEMPLATES = [
  {
    name: 'Pickleball Pro Action',
    sport: 'pickleball',
    url: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Badminton Smashing Rally',
    sport: 'badminton',
    url: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Box Cricket Tournament Highlight',
    sport: 'box_cricket',
    url: 'https://images.unsplash.com/photo-1531415080290-bc9854503f37?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Volleyball Spike & Block',
    sport: 'volleyball',
    url: 'https://images.unsplash.com/photo-1592656094267-764a45028526?auto=format&fit=crop&w=800&q=80',
  }
];

export default function AdminGalleryPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [sports, setSports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState('all');

  // Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [form, setForm] = useState({
    title: '',
    description: '',
    sport: 'pickleball',
    mediaUrl: '',
    mediaType: 'image' as 'image' | 'video',
    mediaFile: null as string | null,
  });

  const fetchGallery = useCallback(async () => {
    try {
      const { data } = await api.get('/gallery');
      setItems(data.items || []);
    } catch {
      toast.error('Failed to load gallery items');
    } finally {
      setTimeout(() => setLoading(false), 0);
    }
  }, []);

  const fetchSports = useCallback(async () => {
    try {
      const { data } = await api.get('/sports');
      setSports(data.sports || []);
      if (data.sports?.length > 0) {
        setForm(f => ({ ...f, sport: data.sports[0].id }));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.replace('/');
      return;
    }
    const t = setTimeout(() => {
      fetchGallery();
      fetchSports();
    }, 0);
    return () => clearTimeout(t);
  }, [authLoading, isAdmin, router, fetchGallery, fetchSports]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const detectedType = file.type.startsWith('video/') ? 'video' : 'image';
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm(f => ({
        ...f,
        mediaFile: reader.result as string,
        mediaType: detectedType,
        mediaUrl: '', // Reset preset URL since file is selected
      }));
      toast.success(`${file.name} loaded successfully!`);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title) {
      toast.error('Title is required');
      return;
    }
    
    const payloadMedia = form.mediaFile || form.mediaUrl;
    if (!payloadMedia) {
      toast.error('Please upload a media file or select a stock template');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/gallery', {
        title: form.title,
        description: form.description,
        sport: form.sport,
        media: payloadMedia,
        mediaType: form.mediaType,
      });
      toast.success('Gallery highlight published successfully!');
      setShowUploadModal(false);
      setForm({
        title: '',
        description: '',
        sport: sports[0]?.id || 'pickleball',
        mediaUrl: '',
        mediaType: 'image',
        mediaFile: null,
      });
      fetchGallery();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create highlight');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this gallery item?')) return;
    try {
      await api.delete(`/gallery/${id}`);
      toast.success('Gallery highlight deleted');
      fetchGallery();
    } catch {
      toast.error('Failed to delete item');
    }
  };

  const selectStockTemplate = (url: string, sportId: string) => {
    setForm(f => ({
      ...f,
      mediaUrl: url,
      mediaFile: null,
      mediaType: 'image',
      sport: sportId,
    }));
    toast.success('Preset stock image selected!');
  };

  // Filters
  const filteredItems = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesSport = sportFilter === 'all' || item.sport === sportFilter;
    return matchesSearch && matchesSport;
  });

  if (authLoading || loading) {
    return (
      <div style={{ padding: '32px' }}>
        <div className={styles.skeleton} style={{ height: '300px', borderRadius: '16px', marginBottom: '24px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
          <div className={styles.skeleton} style={{ height: '240px', borderRadius: '12px' }} />
          <div className={styles.skeleton} style={{ height: '240px', borderRadius: '12px' }} />
          <div className={styles.skeleton} style={{ height: '240px', borderRadius: '12px' }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 32px 120px' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px', marginBottom: '32px' }}>
        <div>
          <h1 className={styles.pageTitle}>Gallery Highlights Manager</h1>
          <p className={styles.pageSubtitle}>Upload photos and videos of match gameplay to be showcased publicly on the stories section.</p>
        </div>
        <button className={styles.btnPrimary} onClick={() => setShowUploadModal(true)}>
          <Plus size={18} /> Publish Highlight
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className={styles.section} style={{ padding: '16px 24px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div className={styles.searchContainer} style={{ marginBottom: 0, width: '100%', maxWidth: '360px' }}>
          <span className={styles.searchIcon} style={{ display: 'flex', alignItems: 'center' }}><Search size={16} className="text-secondary" /></span>
          <input
            type="text"
            placeholder="Search highlights by title..."
            className={styles.searchInput}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Filter size={14} style={{ color: 'var(--am-on-surface-var)' }} />
          <button
            onClick={() => setSportFilter('all')}
            style={{
              padding: '6px 14px',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              borderRadius: '9999px',
              background: sportFilter === 'all' ? 'var(--am-primary)' : 'transparent',
              color: sportFilter === 'all' ? 'var(--am-on-primary)' : 'var(--am-on-surface)',
              border: sportFilter === 'all' ? 'none' : '1px solid var(--am-outline)',
              cursor: 'pointer',
            }}
          >
            All
          </button>
          {sports.map(s => (
            <button
              key={s.id}
              onClick={() => setSportFilter(s.id)}
              style={{
                padding: '6px 14px',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                borderRadius: '9999px',
                background: sportFilter === s.id ? 'var(--am-primary)' : 'transparent',
                color: sportFilter === s.id ? 'var(--am-on-primary)' : 'var(--am-on-surface)',
                border: sportFilter === s.id ? 'none' : '1px solid var(--am-outline)',
                cursor: 'pointer',
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Highlights */}
      {filteredItems.length === 0 ? (
        <div className={styles.section} style={{ textAlign: 'center', padding: '64px 24px' }}>
          <ImageIcon size={48} style={{ color: 'var(--am-outline)', marginBottom: '16px' }} />
          <h3 style={{ margin: 0, fontWeight: 700, color: 'var(--am-on-surface)' }}>No Highlights Published</h3>
          <p style={{ color: 'var(--am-on-surface-var)', margin: '8px 0 0', fontSize: '13px' }}>Publish your first action-packed moment to get started.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
          {filteredItems.map((item) => (
            <motion.div
              layout
              key={item._id}
              className={styles.section}
              style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '360px', position: 'relative' }}
            >
              {/* Media Viewport */}
              <div style={{ background: '#000000', height: '180px', position: 'relative', overflow: 'hidden' }}>
                {item.mediaType === 'video' ? (
                  <video src={item.mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted playsInline />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.mediaUrl} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )}
                
                {/* Media Type Tag */}
                <span style={{ position: 'absolute', top: '12px', left: '12px', background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)', color: 'var(--bg-card)', fontSize: '9px', fontWeight: 800, padding: '4px 8px', borderRadius: '4px', textTransform: 'uppercase', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  {item.mediaType === 'video' ? <Video size={10} /> : <ImageIcon size={10} />} {item.mediaType}
                </span>

                {/* Sport Label */}
                <span style={{ position: 'absolute', top: '12px', right: '12px', background: 'var(--am-primary)', color: 'var(--am-on-primary)', fontSize: '9px', fontWeight: 900, padding: '4px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
                  {item.sport.replace('_', ' ')}
                </span>
              </div>

              {/* Card Body */}
              <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--am-on-surface)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {item.title}
                  </h3>
                  <p style={{ margin: '6px 0 0', fontSize: '12px', color: 'var(--am-on-surface-var)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.5 }}>
                    {item.description || 'No description provided.'}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--am-outline-variant)', paddingTop: '12px', marginTop: '12px' }}>
                  <span style={{ fontSize: '10px', color: 'var(--am-on-surface-var)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={10} /> {new Date(item.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </span>
                  
                  <button
                    className={styles.actionBtn}
                    onClick={() => handleDelete(item._id)}
                    style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--color-danger)', border: 'none', padding: '6px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
                    title="Delete Highlight"
                  >
                    <Trash2 size={12} /> DELETE
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Publish Highlight Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className={styles.modalOverlay} onClick={() => setShowUploadModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={styles.modalContent}
              style={{ maxWidth: '640px' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <h2 className={styles.modalTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={20} style={{ color: 'var(--am-primary)' }} /> Publish Story Highlight
                </h2>
                <button className={styles.actionBtn} onClick={() => setShowUploadModal(false)}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Highlight Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Magnificent Pickleball Doubles Rally"
                    className={styles.formInput}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Story Narrative / Description</label>
                  <textarea
                    rows={2}
                    placeholder="Provide a cinematic context or recount the incredible moment..."
                    className={styles.formInput}
                    value={form.description}
                    style={{ resize: 'none' }}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>

                <div className={styles.grid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Discipline</label>
                    <select
                      className={styles.formSelect}
                      value={form.sport}
                      onChange={(e) => setForm({ ...form, sport: e.target.value })}
                    >
                      {sports.map(s => (
                        <option key={s.id} value={s.id}>{s.name.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Media Type</label>
                    <select
                      className={styles.formSelect}
                      value={form.mediaType}
                      onChange={(e) => setForm({ ...form, mediaType: e.target.value as 'image' | 'video' })}
                    >
                      <option value="image">IMAGE File</option>
                      <option value="video">VIDEO File</option>
                    </select>
                  </div>
                </div>

                {/* Curated Stocks Selector */}
                <div>
                  <label className={styles.formLabel} style={{ marginBottom: '8px' }}>Select Stock Preset Image (Or upload below)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                    {STOCK_TEMPLATES.map((tmpl, idx) => {
                      const isSelected = form.mediaUrl === tmpl.url;
                      return (
                        <div
                          key={idx}
                          onClick={() => selectStockTemplate(tmpl.url, tmpl.sport)}
                          style={{
                            height: '64px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            position: 'relative',
                            cursor: 'pointer',
                            border: isSelected ? '2px solid var(--am-primary)' : '1px solid var(--am-outline-variant)',
                            opacity: isSelected ? 1 : 0.6,
                            transition: 'all 0.2s',
                          }}
                          className="hover:scale-105"
                          title={tmpl.name}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={tmpl.url} alt={tmpl.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          {isSelected && (
                            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Check size={16} style={{ color: 'var(--am-primary)' }} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Direct Upload Reader */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Custom Highlight Upload (Image / Video)</label>
                  <div
                    style={{
                      border: '2px dashed var(--am-outline-variant)',
                      borderRadius: '12px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      padding: '24px',
                      textAlign: 'center',
                      position: 'relative',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        opacity: 0,
                        cursor: 'pointer',
                      }}
                    />
                    <Plus size={24} style={{ color: 'var(--am-primary)', marginBottom: '8px' }} />
                    <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: 'var(--am-on-surface)' }}>Click to Select File</p>
                    <p style={{ margin: 0, fontSize: '10px', color: 'var(--am-on-surface-var)', marginTop: '4px' }}>PNG, JPG, MP4 under 20MB</p>
                  </div>

                  {form.mediaFile && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: 'rgba(var(--am-primary-rgb), 0.1)', border: '1px solid var(--am-primary)', borderRadius: '8px', marginTop: '12px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--am-primary)' }}>
                        {form.mediaType.toUpperCase()} READ SUCCESS
                      </span>
                      <span style={{ fontSize: '10px', color: 'var(--am-on-surface-var)' }}>Selected and queued for upload</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                  <button type="button" className={styles.btnGhost} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowUploadModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className={styles.btnPrimary} style={{ flex: 1, justifyContent: 'center' }}>
                    {submitting ? 'Publishing...' : 'Publish Highlight'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
