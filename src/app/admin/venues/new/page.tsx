'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import adminStyles from '../../admin.module.css';
import styles from './addvenue.module.css';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  FileText, 
  Award, 
  Layers, 
  Clock, 
  CheckSquare, 
  Image as ImageIcon, 
  Target, 
  Activity, 
  Trophy 
} from 'lucide-react';

const AMENITIES_LIST = ['Parking', 'Changing Room', 'Cafeteria', 'WiFi', 'AC', 'Lighting', 'First Aid', 'Lockers', 'Spectator Area', 'Showers'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const SPORT_ICON: Record<string, any> = {
  pickleball: Activity, 
  badminton: Award, 
  box_cricket: Trophy, 
  volleyball: Target,
};

interface Court {
  name: string;
  sport: string;
  pricePerHour: number;
  minDuration: number;
  maxDuration: number;
}

export default function AddVenuePage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [cities, setCities] = useState<any[]>([]);
  const [sports, setSports] = useState<any[]>([]);

  useEffect(() => {
    api.get('/cities').then(({ data }) => setCities(data.cities || []));
    api.get('/sports').then(({ data }) => setSports(data.sports || []));
  }, []);

  const [form, setForm] = useState({
    name: '',
    description: '',
    about: '',
    location: { address: '', city: '', state: 'Maharashtra', pincode: '', lat: '', lng: '' },
    sports: [] as string[],
    amenities: [] as string[],
    timings: { open: '06:00', close: '22:00', daysOpen: DAYS },
    images: [] as string[],
    courts: [] as Court[],
  });

  const [newCourt, setNewCourt] = useState<Court>({
    name: '', sport: 'pickleball', pricePerHour: 500, minDuration: 1, maxDuration: 4,
  });

  // Set default sport once sports are loaded
  useEffect(() => {
    if (sports.length > 0) {
      setTimeout(() => {
        setNewCourt(prev => ({ ...prev, sport: prev.sport || sports[0].id }));
      }, 0);
    }
  }, [sports]);

  const toggleSport = (sport: string) => {
    setForm((f) => ({
      ...f,
      sports: f.sports.includes(sport) ? f.sports.filter((s) => s !== sport) : [...f.sports, sport],
    }));
  };

  const toggleAmenity = (a: string) => {
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a],
    }));
  };

  const toggleDay = (day: string) => {
    setForm((f) => ({
      ...f,
      timings: {
        ...f.timings,
        daysOpen: f.timings.daysOpen.includes(day)
          ? f.timings.daysOpen.filter((d) => d !== day)
          : [...f.timings.daysOpen, day],
      },
    }));
  };

  const addCourt = () => {
    if (!newCourt.name) { toast.error('Court name required'); return; }
    if (!newCourt.sport) { toast.error('Sport required'); return; }
    setForm((f) => ({ ...f, courts: [...f.courts, { ...newCourt }] }));
    setNewCourt({ name: '', sport: sports[0]?.id || '', pricePerHour: 500, minDuration: 1, maxDuration: 4 });
    toast.success('Court added!');
  };

  const removeCourt = (i: number) => {
    setForm((f) => ({ ...f, courts: f.courts.filter((_, idx) => idx !== i) }));
  };

  const addImageUrl = (url: string) => {
    if (!url) return;
    setForm((f) => ({ ...f, images: [...f.images, url] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const finalCourts = [...form.courts];
    if (finalCourts.length === 0 && newCourt.name && newCourt.sport) {
      finalCourts.push({ ...newCourt });
    }

    if (finalCourts.length === 0) {
      toast.error('Add at least one court');
      return;
    }

    const uniqueSports = Array.from(new Set(finalCourts.map(c => c.sport)));
    
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        courts: finalCourts,
        sports: uniqueSports,
        location: {
          ...form.location,
          lat: form.location.lat ? parseFloat(form.location.lat) : undefined,
          lng: form.location.lng ? parseFloat(form.location.lng) : undefined,
        },
      };
      await api.post('/venues', payload);
      toast.success('Venue listed successfully!');
      router.push('/admin/venues');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create venue');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: '32px 32px 120px', maxWidth: '850px', margin: '0 auto' }}>
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: '32px' }}
      >
        <Link 
          href="/admin/venues" 
          className={adminStyles.btnOutline} 
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '20px', padding: '8px 16px', fontSize: '13px' }}
        >
          <ArrowLeft size={14} /> Back to Arena Manager
        </Link>
        <div className={adminStyles.pageHeader}>
          <h1 className={adminStyles.pageTitle}>New Arena</h1>
          <p className={adminStyles.pageSubtitle}>Provision a high-performance physical sports facility segment.</p>
        </div>
      </motion.div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {/* Basic Info */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.1 }} 
          className={adminStyles.section}
          style={{ padding: '24px', marginBottom: '20px' }}
        >
          <h3 className={adminStyles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', fontSize: '18px', fontWeight: 600 }}>
            <FileText size={20} style={{ color: 'var(--am-primary)' }} /> Identity & Location
          </h3>
          <div className={styles.grid2}>
            <div className={adminStyles.formGroup}>
              <label className={adminStyles.formLabel}>Arena Name</label>
              <input className={adminStyles.formInput} placeholder="e.g. Grand Slam Arena" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className={adminStyles.formGroup}>
              <label className={adminStyles.formLabel}>Target City</label>
              <select className={adminStyles.formSelect} value={form.location.city} onChange={(e) => setForm((f) => ({ ...f, location: { ...f.location, city: e.target.value } }))} required>
                <option value="">SELECT OPERATIONAL HUB</option>
                {cities.map(c => <option key={c._id} value={c.name}>{c.name.toUpperCase()}</option>)}
              </select>
            </div>
          </div>
          <div className={adminStyles.formGroup} style={{ marginTop: '16px' }}>
            <label className={adminStyles.formLabel}>Geographic Address</label>
            <input className={adminStyles.formInput} placeholder="Plot No, Building Name, Street, Landmark" value={form.location.address} onChange={(e) => setForm((f) => ({ ...f, location: { ...f.location, address: e.target.value } }))} required />
          </div>
          <div className={styles.grid2} style={{ marginTop: '16px' }}>
            <div className={adminStyles.formGroup}>
              <label className={adminStyles.formLabel}>Postal Code</label>
              <input className={adminStyles.formInput} placeholder="400001" value={form.location.pincode} onChange={(e) => setForm((f) => ({ ...f, location: { ...f.location, pincode: e.target.value } }))} />
            </div>
            <div className={adminStyles.formGroup}>
              <label className={adminStyles.formLabel}>State</label>
              <input className={adminStyles.formInput} value={form.location.state} onChange={(e) => setForm((f) => ({ ...f, location: { ...f.location, state: e.target.value } }))} />
            </div>
          </div>
          <div className={adminStyles.formGroup} style={{ marginTop: '16px' }}>
            <label className={adminStyles.formLabel}>Marketing Description</label>
            <textarea className={adminStyles.formInput} rows={3} style={{ resize: 'vertical' }} placeholder="Describe the atmosphere and unique selling points..." value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} required />
          </div>
        </motion.div>

        {/* Sports */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.2 }} 
          className={adminStyles.section}
          style={{ padding: '24px', marginBottom: '20px' }}
        >
          <h3 className={adminStyles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', fontSize: '18px', fontWeight: 600 }}>
            <Award size={20} style={{ color: 'var(--am-primary)' }} /> Available Disciplines
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--am-on-surface-var)', marginBottom: '16px', fontWeight: 500 }}>Select sports supported at this arena</p>
          <div className={styles.sportGrid}>
            {sports.map((sport) => {
              const SportIcon = SPORT_ICON[sport.id] || Target;
              const isActive = form.sports.includes(sport.id);
              return (
                <label key={sport.id} className={`${styles.sportOption} ${isActive ? styles.sportOptionActive : ''}`}>
                  <input type="checkbox" checked={isActive} onChange={() => toggleSport(sport.id)} style={{ display: 'none' }} />
                  <div style={{ transform: isActive ? 'scale(1.1)' : 'none', transition: 'transform 0.2s ease', marginBottom: '12px', color: isActive ? 'var(--am-primary)' : 'var(--am-outline)' }}>
                    <SportIcon size={28} />
                  </div>
                  <span className={styles.sportName}>{sport.name}</span>
                  <span className={styles.sportPlayers}>{sport.maxPlayers} MAX</span>
                </label>
              );
            })}
          </div>
        </motion.div>

        {/* Courts */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.3 }} 
          className={adminStyles.section}
          style={{ padding: '24px', marginBottom: '20px' }}
        >
          <h3 className={adminStyles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', fontSize: '18px', fontWeight: 600 }}>
            <Layers size={20} style={{ color: 'var(--am-primary)' }} /> Inventory Management
          </h3>
          
          {form.courts.length > 0 && (
            <div className={styles.courtsList}>
              {form.courts.map((c, i) => {
                const SportIcon = SPORT_ICON[c.sport] || Target;
                return (
                  <div key={i} className={styles.courtItem}>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: '15px', textTransform: 'uppercase', color: 'var(--am-on-surface)' }}>{c.name}</p>
                      <p style={{ fontSize: '11px', color: 'var(--am-on-surface-var)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 500 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--am-primary)', fontWeight: 600 }}>
                          <SportIcon size={12} /> {sports.find(s => s.id === c.sport)?.name || c.sport}
                        </span>
                        <span className="opacity-30">|</span>
                        <span>₹{c.pricePerHour}/HR</span>
                        <span className="opacity-30">|</span>
                        <span>{c.minDuration}H MIN</span>
                      </p>
                    </div>
                    <button type="button" className={adminStyles.btnOutline} style={{ padding: '6px 12px', fontSize: '11px', color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }} onClick={() => removeCourt(i)}>DELETE</button>
                  </div>
                );
              })}
            </div>
          )}

          <div className={styles.addCourtBox}>
            <h4 style={{ textTransform: 'uppercase', fontSize: '12px', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--am-primary)', marginBottom: '16px' }}>Provision New Court Segment</h4>
            <div className={styles.grid2}>
              <div className={adminStyles.formGroup}>
                <label className={adminStyles.formLabel}>Designation</label>
                <input className={adminStyles.formInput} placeholder="Main Court Alpha" value={newCourt.name} onChange={(e) => setNewCourt((c) => ({ ...c, name: e.target.value }))} />
              </div>
              <div className={adminStyles.formGroup}>
                <label className={adminStyles.formLabel}>Sport Discipline</label>
                <select className={adminStyles.formSelect} value={newCourt.sport} onChange={(e) => setNewCourt((c) => ({ ...c, sport: e.target.value }))}>
                  {sports.map((s) => <option key={s.id} value={s.id}>{s.name.toUpperCase()}</option>)}
                </select>
              </div>
            </div>
            <div className={`${styles.grid3} mt-4`}>
              <div className={adminStyles.formGroup}>
                <label className={adminStyles.formLabel}>Hourly Rate (₹)</label>
                <input type="number" className={adminStyles.formInput} value={newCourt.pricePerHour} onChange={(e) => setNewCourt((c) => ({ ...c, pricePerHour: parseInt(e.target.value) }))} />
              </div>
              <div className={adminStyles.formGroup}>
                <label className={adminStyles.formLabel}>Min Duration</label>
                <input type="number" className={adminStyles.formInput} min={1} value={newCourt.minDuration} onChange={(e) => setNewCourt((c) => ({ ...c, minDuration: parseInt(e.target.value) }))} />
              </div>
              <div className={adminStyles.formGroup}>
                <label className={adminStyles.formLabel}>Max Duration</label>
                <input type="number" className={adminStyles.formInput} min={1} value={newCourt.maxDuration} onChange={(e) => setNewCourt((c) => ({ ...c, maxDuration: parseInt(e.target.value) }))} />
              </div>
            </div>
            <button type="button" className={adminStyles.btnPrimary} style={{ width: '100%', marginTop: '16px', padding: '12px', justifyContent: 'center' }} onClick={addCourt}>ADD TO INVENTORY</button>
          </div>
        </motion.div>

        {/* Timings */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.4 }} 
          className={adminStyles.section}
          style={{ padding: '24px', marginBottom: '20px' }}
        >
          <h3 className={adminStyles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', fontSize: '18px', fontWeight: 600 }}>
            <Clock size={20} style={{ color: 'var(--am-primary)' }} /> Time Window
          </h3>
          <div className={styles.grid2}>
            <div className={adminStyles.formGroup}>
              <label className={adminStyles.formLabel}>Alpha (Opening)</label>
              <input type="time" className={adminStyles.formInput} value={form.timings.open} onChange={(e) => setForm((f) => ({ ...f, timings: { ...f.timings, open: e.target.value } }))} />
            </div>
            <div className={adminStyles.formGroup}>
              <label className={adminStyles.formLabel}>Omega (Closing)</label>
              <input type="time" className={adminStyles.formInput} value={form.timings.close} onChange={(e) => setForm((f) => ({ ...f, timings: { ...f.timings, close: e.target.value } }))} />
            </div>
          </div>
          <div className={adminStyles.formGroup} style={{ marginTop: '16px' }}>
            <label className={adminStyles.formLabel} style={{ marginBottom: '8px' }}>Operational Days</label>
            <div className={styles.daysGrid}>
              {DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  className={`${styles.dayBtn} ${form.timings.daysOpen.includes(day) ? styles.dayBtnActive : ''}`}
                  onClick={() => toggleDay(day)}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Amenities */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.5 }} 
          className={adminStyles.section}
          style={{ padding: '24px', marginBottom: '20px' }}
        >
          <h3 className={adminStyles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', fontSize: '18px', fontWeight: 600 }}>
            <CheckSquare size={20} style={{ color: 'var(--am-primary)' }} /> Feature Integration
          </h3>
          <div className={styles.amenitiesGrid}>
            {AMENITIES_LIST.map((a) => (
              <label key={a} className={`${styles.amenityOption} ${form.amenities.includes(a) ? styles.amenityOptionActive : ''}`}>
                <input type="checkbox" checked={form.amenities.includes(a)} onChange={() => toggleAmenity(a)} style={{ display: 'none' }} />
                {a.toUpperCase()}
              </label>
            ))}
          </div>
        </motion.div>

        {/* Images */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.6 }} 
          className={adminStyles.section}
          style={{ padding: '24px', marginBottom: '24px' }}
        >
          <h3 className={adminStyles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', fontSize: '18px', fontWeight: 600 }}>
            <ImageIcon size={20} style={{ color: 'var(--am-primary)' }} /> Visual Documentation
          </h3>
          {form.images.length > 0 && (
            <div className={styles.imagesList}>
              {form.images.map((img, i) => (
                <div key={i} className={styles.imagePreview}>
                  <img src={img} alt="" style={{ width: '120px', height: '80px', objectFit: 'cover', borderRadius: '8px' }} />
                  <button type="button" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }))}>✕</button>
                </div>
              ))}
            </div>
          )}
          <div className={styles.addImageRow}>
            <input
              type="url"
              className={adminStyles.formInput}
              style={{ flex: 1 }}
              placeholder="Visual Asset Source (https://...)"
              id="imageUrlInput"
            />
            <button type="button" className={adminStyles.btnOutline} style={{ padding: '0 24px', height: '48px', fontSize: '13px' }} onClick={() => {
              const input = document.getElementById('imageUrlInput') as HTMLInputElement;
              addImageUrl(input.value);
              input.value = '';
            }}>
              ADD ASSET
            </button>
          </div>
        </motion.div>

        <button type="submit" className={adminStyles.btnPrimary} style={{ width: '100%', padding: '16px', fontSize: '16px', fontWeight: 700, justifyContent: 'center' }} disabled={submitting}>
          {submitting ? 'PROCESSING DEPLOYMENT...' : 'DEPLOY ARENA TO ECOSYSTEM'}
        </button>
      </form>
    </div>
  );
}
