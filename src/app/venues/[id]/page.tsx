'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import styles from './venue.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { 
  MapPin, 
  Star, 
  Share2, 
  Heart, 
  Zap, 
  Target, 
  Trophy, 
  CircleDot,
  CheckCircle2,
  ParkingCircle,
  Coffee,
  Wifi,
  Wind,
  Lightbulb,
  PlusSquare,
  Lock,
  ChevronRight,
  Clock,
  CalendarDays
} from 'lucide-react';

const SPORT_ICONS: Record<string, any> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

const AMENITY_ICONS: Record<string, any> = {
  Parking: ParkingCircle,
  'Changing Room': CheckCircle2,
  Cafeteria: Coffee,
  WiFi: Wifi,
  AC: Wind,
  Lighting: Lightbulb,
  'First Aid': PlusSquare,
  Lockers: Lock,
};

function VenueDetailContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [venue, setVenue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [isFav, setIsFav] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [activeTab, setActiveTab] = useState<'courts' | 'amenities' | 'reviews' | 'about'>('courts');

  useEffect(() => {
    api.get(`/venues/${id}`).then(({ data }) => {
      setVenue(data.venue);
      if (user) {
        api.get('/users/profile').then(({ data: ud }) => {
          setIsFav(ud.user.favouriteVenues?.some((v: any) => v._id === id || v === id));
        }).catch(() => {});
      }
    }).catch(() => toast.error('Venue not found')).finally(() => setLoading(false));
  }, [id, user]);

  const handleFav = async () => {
    if (!user) { toast.error('Sign in to save favourites'); return; }
    try {
      const { data } = await api.post(`/venues/${id}/favourite`);
      setIsFav(data.isFavourite);
      toast.success(data.isFavourite ? '❤️ Added to favourites' : '💔 Removed');
    } catch (err) {
      toast.error('Failed to update favourites');
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast.error('Sign in to leave a review'); return; }
    setSubmittingReview(true);
    try {
      await api.post(`/venues/${id}/reviews`, { rating: reviewRating, comment: reviewComment });
      toast.success('Review submitted! ⭐');
      setReviewComment('');
      const { data } = await api.get(`/venues/${id}`);
      setVenue(data.venue);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const renderStars = (rating: number, interactive = false) => {
    return Array.from({ length: 5 }, (_, i) => {
      const isFilled = i < (interactive ? reviewRating : Math.round(rating));
      return (
        <button
          key={i}
          type="button"
          onClick={interactive ? () => setReviewRating(i + 1) : undefined}
          style={{
            background: 'none',
            border: 'none',
            cursor: interactive ? 'pointer' : 'default',
            padding: '0 4px',
            outline: 'none',
          }}
        >
          <Star
            size={interactive ? 32 : 16}
            fill={isFilled ? 'var(--warning)' : 'none'}
            color={isFilled ? 'var(--warning)' : 'var(--outline-variant)'}
            style={{ display: 'inline-block', verticalAlign: 'middle' }}
          />
        </button>
      );
    });
  };

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '100px' }}>
        <div className="skeleton" style={{ height: '500px', borderRadius: 'var(--radius-xl)', marginBottom: '32px' }} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="skeleton" style={{ height: '80px', borderRadius: 'var(--radius-lg)', marginBottom: '24px' }} />
            <div className="skeleton" style={{ height: '400px', borderRadius: 'var(--radius-lg)' }} />
          </div>
          <div className="skeleton" style={{ height: '500px', borderRadius: 'var(--radius-lg)' }} />
        </div>
      </div>
    );
  }

  if (!venue) return null;

  const formatDays = (days: string[]) => {
    if (!days || days.length === 0) return 'Not available';
    if (days.length === 7) return 'Open Everyday';
    if (days.length === 5 && !days.includes('Saturday') && !days.includes('Sunday')) return 'Mon - Fri';
    if (days.length === 2 && days.includes('Saturday') && days.includes('Sunday')) return 'Weekends Only';
    return days.map(d => d.slice(0, 3)).join(', ');
  };

  return (
    <div className="container" style={{ paddingTop: '48px', paddingBottom: 'calc(120px + env(safe-area-inset-bottom))' }}>
      {/* Hero Gallery Section — Cinematic Layout */}
      <section className={styles.galleryLayout}>
        <div className={styles.mainGallery}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className={styles.mainImage}
          >
            <Image src={venue.images[activeImage]} alt={venue.name} fill className={styles.mainImg} />
            <div className={styles.galleryOverlay}>
              <div className="flex gap-2">
                {venue.sports.map((s: string) => (
                  <span key={s} className={styles.sportBadge}>{s.replace('_', ' ')}</span>
                ))}
                <span className={styles.ratingBadge} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Star size={14} fill="var(--warning)" style={{ color: 'var(--warning)' }} /> {venue.rating.toFixed(1)} <span className="opacity-50 ml-1">({venue.totalReviews})</span>
                </span>
              </div>
              <h1 className={styles.venueName}>{venue.name}</h1>
              <p className={styles.venueLocation}>
                <MapPin size={20} className="text-primary" /> {venue.location.address}, {venue.location.city?.name || venue.location.city}
              </p>
            </div>
          </motion.div>
          
          <div className={styles.thumbnails}>
            {venue.images.map((img: string, i: number) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.05 }}
                className={`${styles.thumbnail} ${i === activeImage ? styles.thumbnailActive : ''} relative`}
                onClick={() => setActiveImage(i)}
              >
                <Image src={img} alt="" fill className="object-cover rounded-lg" />
              </motion.div>
            ))}
          </div>
        </div>
        
        <aside className={styles.venueBrief}>
          <div className={styles.briefActions}>
            <button className={`${styles.actionBtn} ${isFav ? styles.favActive : ''}`} onClick={handleFav}>
              <Heart size={20} fill={isFav ? 'currentColor' : 'none'} /> 
              <span>{isFav ? 'Saved' : 'Save'}</span>
            </button>
            <button className={styles.actionBtn} onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              toast.success('Link copied to clipboard!');
            }}>
              <Share2 size={20} /> <span>Share</span>
            </button>
          </div>

          <div className={`${styles.quickBookCard} shadow-strong`}>
            <div className={styles.priceTag}>
              <span className="text-on-surface-variant font-black text-xs uppercase tracking-widest opacity-60">Elite Access from</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className={styles.priceAmount}>₹{venue.courts?.length ? Math.min(...venue.courts.map((c: any) => c.pricePerHour)) : '0'}</span>
                <span className="text-on-surface-variant font-black text-lg">/ hour</span>
              </div>
            </div>
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-4 text-on-surface">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                   <Clock className="text-primary" size={20} />
                </div>
                <span className="font-bold text-lg whitespace-nowrap">{venue.timings.open} — {venue.timings.close}</span>
              </div>
              <div className="flex items-center gap-4 text-on-surface">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                  <CalendarDays className="text-primary" size={20} />
                </div>
                <span className="font-bold text-lg">{formatDays(venue.timings.daysOpen)}</span>
              </div>
            </div>
            <button 
              className="btn btn-primary w-full py-6 text-xl font-black shadow-lg hover:translate-y-[-4px]" 
              onClick={() => router.push(`/book/${id}`)}
              style={{ borderRadius: 'var(--radius-xl)' }}
            >
              Book This Arena
            </button>
          </div>
        </aside>
      </section>

      {/* Main Content & Tabs */}
      <div className={styles.contentGrid}>
        <main className={styles.main}>
          <div className={styles.tabs}>
            {(['courts', 'amenities', 'reviews', 'about'] as const).map((tab) => (
              <button
                key={tab}
                className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'reviews' && ` (${venue.totalReviews})`}
                {activeTab === tab && (
                  <motion.div layoutId="activeTab" className={styles.activeTabIndicator} />
                )}
              </button>
            ))}
          </div>

          <div className={styles.tabContent}>
            <AnimatePresence mode="wait">
              {activeTab === 'courts' && (
                <motion.div 
                  key="courts"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={styles.courtsList}
                >
                  {venue.courts?.map((court: any) => {
                    const SportIcon = SPORT_ICONS[court.sport] || CircleDot;
                    return (
                      <div key={court._id} className={styles.courtCard}>
                        <div className={styles.courtHeader}>
                          <div>
                            <h4 className="font-display text-3xl font-black">{court.name}</h4>
                            <div className="flex gap-3 mt-3">
                              <span className={styles.metaPill}>
                                <SportIcon size={14} className="text-primary mr-2" /> {court.sport.replace('_', ' ')}
                              </span>
                              <span className={styles.metaPill}>MAX {court.maxPlayers} PLAYERS</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={styles.courtPriceVal}>₹{court.pricePerHour}</span>
                            <span className="text-on-surface-variant font-black ml-2 text-lg">/hr</span>
                          </div>
                        </div>
                        <button className="btn btn-primary w-full mt-8 py-5 font-black text-lg" onClick={() => router.push(`/book/${id}?courtId=${court._id}&sport=${court.sport}`)}>
                          Check Live Availability <ChevronRight size={20} className="ml-2" />
                        </button>
                      </div>
                    );
                  })}
                </motion.div>
              )}

              {activeTab === 'amenities' && (
                <motion.div 
                  key="amenities"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  className={styles.amenitiesGrid}
                >
                  {venue.amenities?.map((a: string, i: number) => {
                    const AmenityIcon = AMENITY_ICONS[a] || CheckCircle2;
                    return (
                      <motion.div 
                        key={a} 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className={styles.amenityCard}
                      >
                        <div className="w-16 h-16 bg-surface-low rounded-2xl flex items-center justify-center mb-4">
                           <AmenityIcon size={32} className="text-primary" />
                        </div>
                        <span className="font-black text-on-surface">{a}</span>
                      </motion.div>
                    );
                  })}
                </motion.div>
              )}

              {activeTab === 'reviews' && (
                <motion.div 
                  key="reviews"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={styles.reviewsSection}
                >
                  {user && (
                    <form onSubmit={handleReview} className={styles.reviewForm}>
                      <h4 className="font-display text-3xl font-black mb-6">Your Experience</h4>
                      <div className="flex gap-2 mb-8">{renderStars(reviewRating, true)}</div>
                      <textarea
                        className="textarea w-full p-6 text-lg font-medium"
                        placeholder="Tell the community about your match..."
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        rows={5}
                        style={{ borderRadius: 'var(--radius-xl)', border: '1px solid var(--outline-variant)', background: 'var(--surface-low)' }}
                      />
                      <button type="submit" className="btn btn-primary mt-8 px-16 py-4 font-black text-lg" disabled={submittingReview}>
                        {submittingReview ? 'Submitting...' : 'Post Review'}
                      </button>
                    </form>
                  )}
                  <div className={styles.reviewsList}>
                    {venue.reviews?.map((r: any) => (
                      <div key={r._id} className={styles.reviewCard}>
                        <div className={styles.reviewHead}>
                          <div className={styles.reviewerInfo}>
                            <div className={styles.reviewerAvatar}>{r.user?.name?.charAt(0)}</div>
                            <div>
                              <p className="font-black text-xl">{r.user?.name || 'Anonymous'}</p>
                              <span className="text-xs text-primary font-black uppercase tracking-widest">{r.user?.skillLevel || 'Pro'} Athlete</span>
                            </div>
                          </div>
                          <div className="flex gap-1">{renderStars(r.rating)}</div>
                        </div>
                        <p className="text-on-surface-variant font-medium text-lg leading-relaxed">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'about' && (
                <motion.div 
                  key="about"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={styles.aboutSection}
                >
                  <p className="text-2xl leading-relaxed text-on-surface-variant mb-12 font-medium">{venue.about || venue.description}</p>
                  <div style={{ background: 'var(--surface-low)', padding: '48px', borderRadius: 'var(--radius-2xl)', border: '1px solid var(--outline-variant)' }}>
                    <h4 className="font-display text-3xl font-black mb-8">Venue Partner</h4>
                    <div className="flex items-center gap-8">
                      <div className={styles.reviewerAvatar} style={{ width: '80px', height: '80px', fontSize: '2rem' }}>{venue.adminId?.name?.charAt(0)}</div>
                      <div>
                        <p className="font-black text-2xl">{venue.adminId?.name}</p>
                        <p className="text-primary font-black uppercase tracking-widest mt-1">Verified Playo Partner</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>

        <aside className={styles.sidebar}>
          <div className={styles.mapCard}>
            <h3 className="font-display text-2xl font-black mb-8">Location</h3>
            <div className={styles.mapPreview}>
              <div className="w-24 h-24 bg-primary/10 rounded-3xl flex items-center justify-center mb-6">
                <MapPin size={48} className="text-primary" />
              </div>
              <p className="text-center font-bold text-on-surface text-lg mb-8 leading-relaxed">{venue.location.address}</p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.location.address + ' ' + (venue.location.city?.name || venue.location.city))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost w-full py-4 font-black"
              >
                Get Directions
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function VenueDetailPage() {
  return <VenueDetailContent />;
}
