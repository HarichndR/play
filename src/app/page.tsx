'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import VenueCard from '@/components/venue/VenueCard';
import api from '@/lib/api';
import styles from './page.module.css';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import {
  Search, MapPin, Zap, Trophy, Target, CircleDot, ChevronRight,
  Flame, Clock, Star, Calendar, ArrowRight, Repeat2, BarChart2, X, Play, Activity
} from 'lucide-react';
import { AnimatePresence } from 'framer-motion';

const SKILL_STYLES: Record<string, string> = {
  beginner: styles.skillBeginner,
  intermediate: styles.skillIntermediate,
  advanced: styles.skillAdvanced,
  pro: styles.skillPro,
};

const SPORT_ICONS: Record<string, any> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function AnimatedCount({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = Math.ceil(value / 40);
    const t = setInterval(() => {
      start += step;
      if (start >= value) { setDisplay(value); clearInterval(t); }
      else setDisplay(start);
    }, 30);
    return () => clearInterval(t);
  }, [value]);
  return <>{display}</>;
}

export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const [featuredVenues, setFeaturedVenues] = useState<any[]>([]);
  const [recentBooking, setRecentBooking] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [platformStats, setPlatformStats] = useState<any[]>([]);
  const [sports, setSports] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [city, setCity] = useState({ name: 'Pune', state: 'MH' });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [userRank, setUserRank] = useState<number | null>(null);
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [heroImage, setHeroImage] = useState<string>('/images/playo-hero.png');
  const [heroImageIndex, setHeroImageIndex] = useState<number>(0);

  // Available hero images from public/images folder
  const heroImages = [
    '/images/playo-hero.png',
    '/images/cricket.png',
    '/images/badminton.png',
    '/images/volleyball.png',
    '/images/pickleball.png',
    '/images/hero.png',
    '/images/stadium_background.png'
  ];

  const primarySport = user?.sports?.[0] || '';

  // Function to select hero image based on events or primary sport
  const selectHeroImageBasedOnEvents = (sportsList: any[], eventsList: any[], userSports: string[]) => {
    if (userSports.length > 0 && sportsList.length > 0) {
      const userPrimarySport = userSports[0];
      const sport = sportsList.find((s: any) => s.id === userPrimarySport);
      if (sport) {
        const sportName = sport.name?.toLowerCase().replace(/\s+/g, '_') || 'playo-hero';
        const matchingImage = heroImages.find(img => img.includes(sportName));
        if (matchingImage) {
          return matchingImage;
        }
      }
    }
    // Default random selection
    const randomIdx = Math.floor(Math.random() * heroImages.length);
    setHeroImageIndex(randomIdx);
    return heroImages[randomIdx];
  };

  // Auto-rotate hero image every 10 seconds (only when not logged in)
  useEffect(() => {
    if (user || authLoading) return; // Don't auto-rotate when user is logged in or loading

    const interval = setInterval(() => {
      setHeroImageIndex((prev) => {
        const nextIdx = (prev + 1) % heroImages.length;
        setHeroImage(heroImages[nextIdx]);
        return nextIdx;
      });
    }, 10000);
    return () => clearInterval(interval);
  }, [user, authLoading, heroImages.length]);

  // Manual hero image rotation
  const rotateHeroImage = () => {
    const nextIdx = (heroImageIndex + 1) % heroImages.length;
    setHeroImageIndex(nextIdx);
    setHeroImage(heroImages[nextIdx]);
  };

  useEffect(() => {
    const calls: Promise<any>[] = [
      api.get('/venues?limit=6'),
      api.get('/platform/stats'),
      api.get('/cities'),
      api.get('/users/leaderboard?period=all&limit=10'),
      api.get('/sports'),
      api.get('/events?limit=8'),
    ];
    if (user) calls.push(api.get('/bookings/my?limit=3'));

    Promise.all(calls).then(([vRes, sRes, cRes, lRes, spRes, evRes, bRes]) => {
      setFeaturedVenues(vRes.data.venues || []);
      setPlatformStats(sRes.data.stats || []);
      setSports(spRes.data.sports || []);
      setEvents(evRes.data.events || []);
      if (cRes.data.cities?.length) {
        const c = cRes.data.cities[0];
        setCity({ name: c.name, state: c.state || 'MH' });
      }
      const lb = lRes.data.leaderboard || [];
      setLeaderboard(lb);
      if (user) {
        const idx = lb.findIndex((p: any) => p._id === user._id);
        setUserRank(idx >= 0 ? idx + 1 : null);
        const bookings = bRes?.data?.bookings || [];
        setRecentBooking(bookings[0] || null);
      }

      // Set hero image based on user's primary sport or events
      const heroImg = selectHeroImageBasedOnEvents(
        spRes.data.sports || [],
        evRes.data.events || [],
        user?.sports || []
      );
      setHeroImage(heroImg);
    }).finally(() => setLoading(false));
  }, [user]);

  const nextBooking = recentBooking?.status === 'confirmed' && new Date(recentBooking?.date) >= new Date() ? recentBooking : null;
  const mySports = user?.sports || [];
  const sortedSports = [...sports].sort((a, b) =>
    mySports.includes(a.id) === mySports.includes(b.id) ? 0 : mySports.includes(a.id) ? -1 : 1
  );
  const hoursPlayed = user?.stats?.totalHoursPlayed || 0;
  const monthlyGoal = 20;
  const monthlyPct = Math.min(Math.round((hoursPlayed % monthlyGoal) / monthlyGoal * 100), 100);
  const matches = user?.stats?.totalMatches || 0;
  const rating = user?.rating?.overall || 0;

  // Context-aware leaderboard neighbors
  const nearbyPlayers = userRank
    ? leaderboard.slice(Math.max(0, userRank - 2), userRank + 1)
    : leaderboard.slice(0, 3);

  return (
    < main className="page-wrapper" data-sport-accent={primarySport}>

      {/* ── HERO ───────────────────────────── */}
      <section className={styles.hero} style={{ position: 'relative', overflow: 'hidden' }}>
        {/* Hero Background Image */}
        {!authLoading && (
          <div className={styles.heroImageBg}>
            <Image
              key={heroImage}
              src={heroImage}
              alt="Playo Sports Heroes"
              fill
              sizes="100vw"
              className={styles.heroImageBgImg}
              priority
              quality={85}
              onError={(result) => {
                console.error('Image failed to load:', heroImage, result);
              }}
            />
            <div className={styles.heroImageOverlay} />
            {/* Hero Background Rotate Button */}
            <motion.button
              onClick={rotateHeroImage}
              className={styles.heroRotateBtn}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              title="Rotate background image"
            >
              <Repeat2 size={20} />
            </motion.button>
          </div>
        )}

        <div className="container" style={{ position: 'relative', zIndex: 3 }}>
          {!authLoading && user ? (
            /* USER LOGGED IN — Compact, fully balanced asymmetric screen dashboard */
            <div className={styles.heroSplitGrid}>
              <div className={styles.heroLeftPanel}>
                <motion.div
                  className={styles.profileHeaderLeft}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8 }}
                >
                  <div className={styles.profileTextLeft}>
                    <p className="font-black text-xs uppercase tracking-widest text-primary mb-1">DASHBOARD COMMAND CENTER</p>
                    <h1 className={styles.greetingNameLeft}>Welcome back, {user.name.split(' ')[0]} 👋</h1>

                    {/* Compact Stats Badges Bar */}
                    <div className={styles.compactStatsBarLeft}>
                      <div className={styles.compactStatItem}>
                        <Trophy size={14} style={{ color: 'var(--warning, #F59E0B)' }} />
                        <span className={styles.compactStatVal}>{matches}</span>
                        <span className={styles.compactStatLbl}>Matches</span>
                      </div>
                      <div className={styles.compactStatDivider} />
                      <div className={styles.compactStatItem}>
                        <Clock size={14} style={{ color: 'var(--color-primary)' }} />
                        <span className={styles.compactStatVal}>{hoursPlayed}h</span>
                        <span className={styles.compactStatLbl}>Played</span>
                      </div>
                      <div className={styles.compactStatDivider} />
                      <div className={styles.compactStatItem}>
                        <Star size={14} style={{ color: 'var(--color-primary)' }} />
                        <span className={styles.compactStatVal}>{rating.toFixed(1)}</span>
                        <span className={styles.compactStatLbl}>Rating</span>
                      </div>
                      <div className={styles.compactStatDivider} />
                      <div className={styles.compactStatItem}>
                        <BarChart2 size={14} style={{ color: 'var(--color-accent)' }} />
                        <span className={styles.compactStatVal}>{userRank ? `#${userRank}` : '–'}</span>
                        <span className={styles.compactStatLbl}>Rank</span>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Symmetrical Split Dashboard Widgets (stacked vertically in left panel for perfect sizing!) */}
                <div className={styles.splitControlsLeft}>
                  {/* Next session booking / nudge */}
                  {nextBooking ? (
                    <div className={styles.nextBookingCardCenter} style={{ width: '100%' }}>
                      <div className={styles.nextBookingInfo}>
                        <p className={styles.nextBookingLabel} style={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.75rem', color: 'var(--bg-card)' }}>
                          ⚡ Your next session
                        </p>
                        <h3 className={styles.nextBookingVenue} style={{ fontSize: '1.35rem', fontWeight: 900, marginTop: '4px', marginBottom: '8px' }}>
                          {nextBooking.venue?.name || 'Venue'}
                        </h3>
                        <p className={styles.nextBookingMeta} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: 700 }}>
                          <Calendar size={15} /> {new Date(nextBooking.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                          &nbsp;·&nbsp; {nextBooking.timeSlot?.start || ''}
                        </p>
                      </div>
                      <Link href="/bookings" className="btn" style={{ background: 'white', color: 'black', fontWeight: 900, padding: '12px 24px', borderRadius: 'var(--radius-xl)' }}>
                        View Schedule <ArrowRight size={16} />
                      </Link>
                    </div>
                  ) : (
                    <div className={styles.noBookingCardCenter} style={{ width: '100%', padding: '24px' }}>
                      <div>
                        <p className="font-black text-lg" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--warning, #d97706)' }}>
                          Ready to play? <Activity size={18} />
                        </p>
                        <p className={styles.noBookingText} style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '4px' }}>
                          Find a court and book your slot now!
                        </p>
                      </div>
                      <Link href="/venues" className="btn btn-primary px-8 py-3">Book Now</Link>
                    </div>
                  )}

                  {/* Monthly Goals Progress */}
                  <div className={styles.goalCardCenter} style={{ width: '100%', padding: '24px' }}>
                    <p className={styles.heroVisualTitle} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '16px' }}>
                      <Flame size={16} className="text-primary" /> Monthly Goal
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span className="font-black text-2xl" style={{ color: 'var(--text-primary)' }}>{hoursPlayed % monthlyGoal}h</span>
                      <span className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>of {monthlyGoal}h</span>
                    </div>
                    <div style={{ height: 10, background: 'var(--bg-surface)', borderRadius: 99, overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${monthlyPct}%` }}
                        transition={{ delay: 0.5, duration: 1.2, ease: 'circOut' }}
                        style={{ height: '100%', background: 'var(--gradient-primary)', borderRadius: 99 }}
                      />
                    </div>
                    <p className="text-xs font-bold mt-2 uppercase tracking-widest" style={{ color: 'var(--text-muted)', letterSpacing: '0.08em' }}>{monthlyPct}% to Gold Tier</p>
                  </div>
                </div>

                {/* Symmetrical Search Bar Console for Logged In Users */}
                <div className={styles.searchBoxFull} style={{ marginTop: '0px', marginBottom: '24px', width: '100%' }}>
                  <div className={styles.searchInputWrapper}>
                    <Search className="text-primary" size={22} />
                    <input
                      type="text"
                      placeholder="Find another sport venue..."
                      className={styles.searchInput}
                      style={{ fontWeight: 800 }}
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className={styles.searchDivider} />
                  <div className={styles.searchInputWrapper}>
                    <MapPin className="text-primary" size={22} />
                    <span className="font-bold text-primary" style={{ fontWeight: 800 }}>{city.name}, {city.state}</span>
                  </div>
                  <Link href={`/venues?search=${searchQuery}`} className="btn btn-primary px-8 py-3 font-black">
                    Search
                  </Link>
                </div>

                {/* Symmetrical Clean Sport Chip badges */}
                <div className={styles.sportChipsFull} style={{ width: '100%' }}>
                  {sports.map(s => (
                    <Link
                      key={s.id}
                      href={`/venues?sport=${s.id}`}
                      className={`${styles.sportChipFull} ${mySports.includes(s.id) ? styles.sportChipActiveFull : ''}`}
                    >
                      {s.name}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Right column transparent block allows background cricket bowler/batsman to run cleanly! */}
              <div />
            </div>
          ) : !authLoading && !user ? (
            /* GUEST LOGGED OUT — Majestic two-column split layout */
            <div className={styles.heroSplitGrid}>
              <div className={styles.heroLeftPanel}>
                <motion.div
                  className={styles.guestHeroLeft}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8 }}
                >
                  <div className={styles.heroBadge} style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', marginBottom: '16px' }}>
                    PLAYO SPORT-TECH NETWORK
                  </div>
                  <h1 className={styles.heroTitleFull} style={{ fontSize: '3.6rem', lineHeight: 1.1, marginBottom: '16px' }}>
                    Book. Play. <span className="text-gradient">Connect.</span>
                  </h1>

                  <p className={styles.heroSubtitleFull} style={{ fontSize: '1.15rem', marginBottom: '32px' }}>
                    Join the elite community of sports enthusiasts. Access premium facilities across your city — instantly.
                  </p>

                  {/* Interactive Search Console */}
                  <div className={styles.searchBoxFull} style={{ width: '100%', marginBottom: '32px' }}>
                    <div className={styles.searchInputWrapper}>
                      <Search className="text-primary" size={22} />
                      <input
                        type="text"
                        placeholder="Search venues or sports..."
                        className={styles.searchInput}
                        style={{ fontWeight: 800 }}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <div className={styles.searchDivider} />
                    <div className={styles.searchInputWrapper}>
                      <MapPin className="text-primary" size={22} />
                      <span className="font-bold text-primary" style={{ fontWeight: 800 }}>{city.name}, {city.state}</span>
                    </div>
                    <Link href={`/venues?search=${searchQuery}`} className="btn btn-primary px-8 py-3 font-black">
                      Find Venues
                    </Link>
                  </div>

                  {/* Platform Stats Bar Floating Over Video backdrop */}
                  <div className={styles.statsBarFull}>
                    {platformStats.map((s: any) => (
                      <div key={s.label} className={styles.statItem} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <span className={styles.statValue} style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--color-primary)' }}>{s.value}</span>
                        <span className={styles.statLabel} style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</span>
                      </div>
                    ))}
                  </div>

                  {/* Symmetrical Quick Sport Chips Selection */}
                  <div className={styles.sportChipsFull} style={{ width: '100%' }}>
                    {sports.map(s => (
                      <Link key={s.id} href={`/venues?sport=${s.id}`} className={styles.sportChipFull}>
                        {s.name}
                      </Link>
                    ))}
                  </div>
                </motion.div>
              </div>

              {/* Right column transparent block allows background cricket bowler/batsman to run cleanly! */}
              <div />
            </div>
          ) : null}
        </div>
      </section>

      {/* ── PLAYO TRAILER SHOWCASE CENTERPIECE ── */}
      {!user && (
        <section className="section" style={{ paddingBottom: 0, paddingTop: '40px' }}>
          <div className="container" style={{ maxWidth: '1200px' }}>
            <motion.div
              className={styles.fullHeroBannerContainer}
              onClick={() => setIsVideoOpen(true)}
              whileHover={{ scale: 1.015 }}
              transition={{ duration: 0.3 }}
              style={{ margin: '0 auto', cursor: 'pointer' }}
            >
              <div className="relative w-full h-full">
                <Image
                  src="/images/playo-hero.png"
                  alt="Playo Community Matchmaking Arena"
                  fill
                  className={`${styles.fullHeroBannerImg} object-cover`}
                />
              </div>
              <div className={styles.fullHeroBannerOverlay}>
                <div className={styles.playButtonGlow}>
                  <Play size={28} fill="white" />
                </div>
                <div className={styles.fullHeroBannerMeta}>
                  <p className="font-black text-xs uppercase tracking-widest text-primary mb-1">Playo Trailer</p>
                  <h4 className="font-display text-xl font-black text-white leading-tight">Watch the Playo Arena Experience</h4>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* ── SPORT GRID ─────────────────────── */}
      <section className="section">
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.sectionLabel}>{user ? 'Your Disciplines' : 'Explore by Sport'}</p>
              <h2 className={styles.sectionTitle}>
                {user ? <>Pick a <span className="text-gradient">Court</span></> : <>Find Your <span className="text-gradient">Game</span></>}
              </h2>
            </div>
            <Link href="/venues" className={styles.seeAll}>All Venues <ChevronRight size={18} /></Link>
          </div>
          <div className={styles.sportsGrid}>
            {sortedSports.map((sport, i) => (
              <motion.div key={sport.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                viewport={{ once: true }}>
                <Link href={`/venues?sport=${sport.id}`} className={styles.sportCard}>
                  <div className="relative w-full h-full">
                    <Image src={sport.coverImage || `/images/${sport.id === 'box_cricket' ? 'cricket' : sport.id}.png`}
                      alt={sport.name} fill className={`${styles.sportImg} object-cover`} />
                  </div>
                  <div className={styles.sportCardOverlay}>
                    {mySports.includes(sport.id) && (
                      <span className={styles.sportMyBadge}>YOUR SPORT</span>
                    )}
                    {user && !mySports.includes(sport.id) && i === sports.length - 1 && (
                      <span className={styles.sportTryBadge} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>TRY NEW <Flame size={12} /></span>
                    )}
                    <div className={styles.sportCardArrow}><ChevronRight size={20} /></div>
                    <p className={styles.sportCardMeta} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {(() => {
                        const SportIcon = SPORT_ICONS[sport.id] || CircleDot;
                        return <SportIcon size={14} className="text-primary" />;
                      })()}
                      <span>{sport.maxPlayers} Players Max</span>
                    </p>
                    <h3 className={styles.sportCardName}>{sport.name}</h3>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTINUE / RECOMMENDED ─────────── */}
      {user && recentBooking && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <div>
                <p className={styles.sectionLabel}><Repeat2 size={12} style={{ display: 'inline', marginRight: 6 }} />Book Again</p>
                <h2 className={styles.sectionTitle}>Continue Your Journey</h2>
              </div>
              <Link href="/bookings" className={styles.seeAll}>History <ChevronRight size={18} /></Link>
            </div>
            <div className={styles.continueGrid}>
              {[recentBooking].map((b: any, i: number) => (
                <motion.div key={b._id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  viewport={{ once: true }}>
                  <Link href={`/venues/${b.venue?._id || ''}`} className={styles.continueCard}>
                    {b.venue?.images?.[0] && (
                      <div className="relative w-full h-48">
                        <Image src={b.venue.images[0]} alt={b.venue.name} fill className={`${styles.continueImg} object-cover`} />
                      </div>
                    )}
                    <div className={styles.continueBody}>
                      <p className={styles.continueVenueName}>{b.venue?.name || 'Venue'}</p>
                      <p className={styles.continueMeta}>
                        <MapPin size={12} /> {b.venue?.location?.city?.name || city.name}
                        &nbsp;·&nbsp; {b.sport?.replace('_', ' ')}
                      </p>
                      <div className={styles.continueBtn}><Repeat2 size={14} /> Book Again</div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FEATURED VENUES ────────────────── */}
      <section className={`section ${styles.venueSection}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.sectionLabel}>{user ? `Because you play ${mySports[0] || 'sports'}` : 'Handpicked for you'}</p>
              <h2 className={styles.sectionTitle}>Premium <span className="text-gradient">Venues</span></h2>
            </div>
            <Link href="/venues" className={styles.seeAll}>All Venues <ChevronRight size={18} /></Link>
          </div>
          {loading ? (
            <div className={styles.featuredVenuesGrid}>{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 400, borderRadius: 'var(--radius-2xl)' }} />)}</div>
          ) : (
            <div className={styles.featuredVenuesGrid}>{featuredVenues.map(v => <VenueCard key={v._id} venue={v} />)}</div>
          )}
        </div>
      </section>

      {/* ── STREAK WIDGET (logged in only) ─── */}
      {user && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <motion.div className={styles.streakBar}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}>
              <div className={styles.streakEmoji} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '56px', height: '56px', borderRadius: '50%', background: 'var(--bg-surface-variant)' }}>
                {matches > 20 ? <Flame size={32} className="text-primary" /> : matches > 5 ? <Zap size={32} className="text-primary" /> : <Trophy size={32} className="text-warning" />}
              </div>
              <div className={styles.streakText}>
                <h3 className={styles.streakHeading}>
                  {matches > 20 ? "You're on fire!" : matches > 5 ? "Building momentum!" : "Start your journey!"}
                </h3>
                <p className={styles.streakSub}>
                  {matches} matches played · {hoursPlayed}h on the court
                </p>
              </div>
              <div className={styles.streakProgress}>
                <p className={styles.streakProgressLabel}>Monthly Goal</p>
                <div className={styles.streakProgressBar}>
                  <div className={styles.streakProgressFill} style={{ width: `${monthlyPct}%` }} />
                </div>
                <p className={styles.streakProgressNum}>{monthlyPct}% complete</p>
              </div>
              <Link href="/profile" className="btn" style={{ background: 'white', color: 'var(--color-primary)', fontWeight: 900, flexShrink: 0 }}>
                View Profile <ArrowRight size={16} />
              </Link>
            </motion.div>
          </div>
        </section>
      )}

      {/* ── LEADERBOARD RANK TEASER ────────── */}
      <section className="section">
        <div className="container">
          <motion.div className={styles.rankTeaser}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}>
            {userRank && <div className={styles.rankNumber}>#{userRank}</div>}
            <div className={styles.rankTeaserLeft}>
              <p className={styles.sectionLabel} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Trophy size={14} className="text-warning" /> Leaderboard
              </p>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 16 }}>
                {userRank
                  ? <>You're ranked <span className="text-gradient">#{userRank}</span></>
                  : <>Top <span className="text-gradient">Athletes</span></>
                }
              </h2>
              <p className="text-secondary font-bold mb-8">
                {userRank
                  ? `${Math.max(0, userRank - 1)} more wins to climb the board!`
                  : 'Sign in and compete with athletes in your city.'}
              </p>
              <Link href="/leaderboard" className="btn btn-primary px-8 py-4 font-black">
                View Full Leaderboard <ArrowRight size={16} />
              </Link>
            </div>
            <div className={styles.rankPlayerList}>
              {nearbyPlayers.map((p: any, i) => {
                const isYou = user && p._id === user._id;
                const rank = userRank ? userRank - (nearbyPlayers.length - 1 - i) : i + 1;
                return (
                  <div key={p._id} className={`${styles.rankPlayerRow} ${isYou ? styles.rankPlayerRowYou : ''}`}>
                    <div className={`${styles.rankBadge} ${isYou ? styles.rankBadgeYou : ''}`}>#{rank}</div>
                    <span className={styles.rankPlayerName}>{isYou ? `${p.name} (You)` : p.name}</span>
                    <span className={styles.rankPlayerScore} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      {p.rating?.overall?.toFixed(1)} <Star size={14} fill="var(--warning)" style={{ color: 'var(--warning)' }} />
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── TRUST BANNER (guests only) ────── */}
      {!user && (
        <section className="section">
          <div className="container">
            <div className={styles.trustBanner}>
              <div>
                <h2 className="font-display text-5xl font-black tracking-tight mb-6 leading-tight">
                  Elevate Your Game with<br />the <span className="text-gradient">Playo Community</span>
                </h2>
                <p className="text-xl text-secondary mb-10 max-w-xl leading-relaxed">
                  Join 100,000+ athletes. Skill-based matchmaking, verified venues, real-time bookings.
                </p>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <Link href="/auth/register" className="btn btn-primary px-10 py-5 text-lg">Join the Elite</Link>
                  <Link href="/leaderboard" className="btn btn-ghost px-10 py-5 text-lg font-bold">View Leaderboard</Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── VIDEO MODAL ────────────────── */}
      <AnimatePresence>
        {isVideoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 md:p-12 bg-black/90 backdrop-blur-xl"
            onClick={() => setIsVideoOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 40 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 40 }}
              className="relative w-full max-w-6xl aspect-video rounded-[2rem] overflow-hidden shadow-2xl border border-white/10"
              onClick={e => e.stopPropagation()}
            >
              <button
                onClick={() => setIsVideoOpen(false)}
                className="absolute top-6 right-6 z-10 p-4 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full text-white transition-all"
              >
                <X size={24} />
              </button>
              <iframe
                width="100%"
                height="100%"
                src="https://www.youtube.com/embed/pX70UdrWc3I?autoplay=1&controls=1&modestbranding=1&rel=0"
                title="Playo Cinematic Story"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

