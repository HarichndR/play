'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import styles from './eventDetail.module.css';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { 
  MapPin, 
  Share2, 
  Target, 
  Trophy, 
  Zap, 
  CircleDot,
  Calendar,
  Clock,
  Users,
  Trophy as TrophyIcon,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  Copy,
  Star,
  Ticket
} from 'lucide-react';
import RatePlayersModal from '@/components/events/RatePlayersModal';

const SPORT_ICONS: Record<string, any> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

function EventDetailContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [joining, setJoining] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showRateModal, setShowRateModal] = useState(false);
  const [inviteInput, setInviteInput] = useState('');

  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 150]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0.4]);
  const showFloatingBtn = useTransform(scrollY, [600, 700], [0, 1]);

  const fetchEvent = useCallback(async () => {
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data.event);
    } catch {
      toast.error('Event not found');
    } finally {
      setTimeout(() => setLoading(false), 0);
    }
  }, [id]);

  useEffect(() => {
    setTimeout(() => {
      fetchEvent();
    }, 0);
  }, [fetchEvent]);

  const handleJoin = async () => {
    if (!user) { toast.error('Sign in to join this match'); return; }
    setJoining(true);
    try {
      const { data } = await api.post(`/events/${id}/join`);
      toast.success(data.message || 'Join request sent to host! 🏅');
      fetchEvent();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to join event');
    } finally {
      setJoining(false);
    }
  };

  const handleApprovePlayer = async (playerId: string) => {
    setProcessingId(playerId);
    try {
      await api.patch(`/events/${id}/players/${playerId}/approve`);
      toast.success('Athlete approved to join!');
      fetchEvent();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to approve athlete');
    } finally {
      setProcessingId(null);
    }
  };

  const handleShare = async () => {
    try {
      const { data } = await api.get(`/events/${id}/share`);
      const text = `${data.shareText}\n${data.inviteUrl || data.shareUrl}`;
      await navigator.clipboard.writeText(text);
      toast.success('Share link copied!');
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  const handleJoinByCode = async () => {
    if (!inviteInput.trim()) {
      toast.error('Enter an invite code');
      return;
    }
    if (!user) {
      toast.error('Sign in to join');
      router.push(`/auth/login?redirect=/join/${inviteInput.trim()}`);
      return;
    }
    try {
      const { data } = await api.get(`/bookings/invite/${inviteInput.trim().toUpperCase()}`);
      toast.success(data.message || 'Joined successfully!');
      fetchEvent();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid invite code');
    }
  };

  const handleRejectPlayer = async (playerId: string) => {
    setProcessingId(playerId);
    try {
      await api.patch(`/events/${id}/players/${playerId}/reject`);
      toast.success('Join request declined');
      fetchEvent();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to decline request');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '100px' }}>
        <div className="skeleton" style={{ height: '500px', borderRadius: 'var(--radius-xl)', marginBottom: '32px' }} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="skeleton" style={{ height: '100px', borderRadius: 'var(--radius-lg)', marginBottom: '24px' }} />
            <div className="skeleton" style={{ height: '400px', borderRadius: 'var(--radius-lg)' }} />
          </div>
          <div className="skeleton" style={{ height: '500px', borderRadius: 'var(--radius-lg)' }} />
        </div>
      </div>
    );
  }

  if (!event) return null;

  const SportIcon = SPORT_ICONS[event.sport] || CircleDot;
  const images = event.venue?.images || ['/images/hero.png'];

  const confirmedPlayers = event.players?.filter((p: any) => p.status === 'accepted' || p.status === 'invited') || [];
  const pendingRequests = event.players?.filter((p: any) => p.status === 'pending_host_approval') || [];
  
  const spotsLeft = event.maxPlayers - confirmedPlayers.length;
  
  const myPlayerRecord = event.players?.find((p: any) => (p.user?._id || p.user) === user?._id);
  const isPendingApproval = myPlayerRecord?.status === 'pending_host_approval';
  const isAccepted = myPlayerRecord?.status === 'accepted' || myPlayerRecord?.status === 'invited';

  const isHost = (event.organizer?._id || event.organizer) === user?._id;
  const inviteCode = event.inviteCode || event.booking?.inviteCode;
  const matchEnd = new Date(event.date);
  const [endH, endM] = (event.endTime || '23:59').split(':').map(Number);
  matchEnd.setHours(endH, endM || 0, 0, 0);
  const isMatchPast = matchEnd < new Date();
  const rateablePlayers = confirmedPlayers
    .map((p: any) => {
      const u = p.user;
      if (!u || typeof u !== 'object') return null;
      if (u._id === user?._id) return null;
      return { _id: u._id, name: u.name, avatar: u.avatar, skillLevel: u.skillLevel };
    })
    .filter(Boolean) as { _id: string; name: string; avatar?: string; skillLevel?: string }[];

  return (
    <div className="container" style={{ paddingTop: '48px', paddingBottom: '120px' }}>
      <div className={styles.pageGrid}>
        {/* Main Content Area */}
        <div className={styles.mainCol}>
          {/* Hero Section */}
          <section className={styles.heroSection}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className={styles.mainImageWrapper}
            >
              <motion.img 
                style={{ y: heroY }}
                src={images[activeImage]} 
                alt={event.title} 
                className={styles.mainImg} 
              />
              <motion.div 
                style={{ opacity: heroOpacity }}
                className={`${styles.galleryOverlay} glass`}
              >
                <div className="flex gap-3 mb-6">
                  <span className={styles.sportBadge}>
                    <SportIcon size={16} className="text-primary mr-2" />
                    {event.sport.replace('_', ' ')}
                  </span>
                  <span className={styles.spotsBadge}>
                    {spotsLeft > 0 ? `${spotsLeft} SLOTS LEFT` : 'EVENT FULL'}
                  </span>
                </div>
                <h1 className={styles.eventTitle}>{event.title}</h1>
                <p className={styles.venueLocation}>
                  <MapPin size={20} className="text-primary" /> {event.venue?.name} · {event.venue?.location?.address}
                </p>
              </motion.div>
            </motion.div>
            
            <div className={styles.thumbnails}>
              {images.slice(0, 5).map((img: string, i: number) => (
                <img 
                  key={i} 
                  src={img} 
                  alt="" 
                  className={`${styles.thumbnail} ${i === activeImage ? styles.thumbnailActive : ''}`} 
                  onClick={() => setActiveImage(i)} 
                />
              ))}
            </div>
          </section>

          {/* Details Section */}
          <section className={styles.contentSection}>
            <div className={styles.sectionHeader}>
              <h2 className="font-display text-4xl font-black">Match <span className="text-gradient">Brief</span></h2>
              <div className={styles.headerLine} />
            </div>
            <p className={styles.description}>
              {event.description || `Join us for an high-intensity ${event.sport.replace('_', ' ')} session at ${event.venue?.name}. 
              Whether you are looking to practice your competitive skills or meet new teammates in the city, this match is perfect for ${event.skillLevel || 'advanced'} level players.`}
            </p>

            {/* Organiser Action Command Center */}
            {isHost && pendingRequests.length > 0 && (
              <div style={{ marginBottom: '40px', padding: '24px', background: 'rgba(234, 179, 8, 0.05)', border: '1px solid rgba(234, 179, 8, 0.2)', borderRadius: 'var(--radius-xl)' }}>
                <h3 className="font-display text-2xl font-black mb-2 text-warning flex items-center gap-2">
                  <ShieldCheck size={24} /> Host Command: Join Requests ({pendingRequests.length})
                </h3>
                <p className="text-sm font-medium text-on-surface-variant mb-6">Review pending athlete join requests for this match slot.</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
                  {pendingRequests.map((req: any) => (
                    <div key={req.user?._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className={styles.playerAvatar} style={{ width: '40px', height: '40px' }}>
                          {req.user?.avatar ? <img src={req.user.avatar} alt="" /> : req.user?.name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-black text-base" style={{ color: 'var(--text-primary)' }}>{req.user?.name}</p>
                          <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">{req.user?.skillLevel || 'ELITE'} ATHLETE</p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          className="btn btn-primary"
                          style={{ padding: '8px 16px', fontSize: '12px', borderRadius: 'var(--radius-md)' }}
                          onClick={() => handleApprovePlayer(req.user?._id)}
                          disabled={processingId === req.user?._id}
                        >
                          Approve
                        </button>
                        <button 
                          className="btn text-white bg-red-600 hover:bg-red-700 border-none"
                          style={{ padding: '8px 16px', fontSize: '12px', borderRadius: 'var(--radius-md)' }}
                          onClick={() => handleRejectPlayer(req.user?._id)}
                          disabled={processingId === req.user?._id}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.rosterSection}>
              <div className={styles.sectionHeader}>
                <h2 className="font-display text-4xl font-black">Confirmed <span className="text-gradient">Roster</span></h2>
                <span className={styles.rosterCount}>{confirmedPlayers.length} / {event.maxPlayers}</span>
              </div>
              <div className={styles.playerGrid}>
                {confirmedPlayers.map((p: any, i: number) => {
                  const isPlayerHost = (event.organizer?._id || event.organizer) === (p.user?._id || p.user);
                  return (
                    <div key={i} className={styles.playerCard}>
                      <div className={styles.playerAvatar}>
                        {p.user?.avatar ? <img src={p.user.avatar} alt="" /> : p.user?.name?.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <p className="font-black text-lg">{p.user?.name || 'Athlete'}</p>
                        <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">{p.user?.skillLevel || 'ELITE'}</p>
                      </div>
                      {isPlayerHost && <span className={styles.organizerBadge}>HOST</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Sidebar Area */}
        <aside className={styles.sidebarCol}>
          <div className={styles.stickyContainer}>
            <div className={styles.joinCard}>
              <div className={styles.cardSection}>
                <span className="text-xs font-black uppercase tracking-widest text-on-surface-variant opacity-60">Organized by</span>
                <div className="flex items-center gap-4 mt-4">
                  <div className={styles.organizerAvatar}>
                    {event.organizer?.avatar ? <img src={event.organizer.avatar} alt="" /> : event.organizer?.name?.charAt(0)}
                  </div>
                  <div>
                    <p className="font-black text-lg">{event.organizer?.name}</p>
                    <p className="text-xs font-bold text-primary uppercase tracking-widest">{event.organizer?.skillLevel || 'PRO'} ATHLETE</p>
                  </div>
                </div>
              </div>

              <div className={styles.cardDivider} />

              <div className={styles.cardSection}>
                <span className="text-xs font-black uppercase tracking-widest text-on-surface-variant opacity-60">Match Details</span>
                <div className="flex flex-col gap-5 mt-5">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                      <Calendar size={20} className="text-primary" />
                    </div>
                    <span className="font-bold text-lg">{new Date(event.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                      <Clock size={20} className="text-primary" />
                    </div>
                    <span className="font-bold text-lg">{event.startTime} — {event.endTime}</span>
                  </div>
                </div>
              </div>

              <button 
                className={`btn ${isAccepted ? 'btn-ghost' : 'btn-primary'} w-full py-6 mt-8 text-xl font-black shadow-lg hover:translate-y-[-4px]`}
                disabled={joining || isPendingApproval || isAccepted || spotsLeft <= 0}
                onClick={isAccepted || isPendingApproval ? undefined : handleJoin}
                style={{ borderRadius: 'var(--radius-xl)' }}
              >
                {joining ? 'SENDING REQUEST...' : isPendingApproval ? '⌛ REQUEST PENDING' : isAccepted ? '✅ ALREADY JOINED' : spotsLeft <= 0 ? 'EVENT FULL' : 'REQUEST TO JOIN'}
              </button>
            </div>

            <div className={styles.statCard}>
              <h3 className="font-display text-xl font-black mb-6">Match Specs</h3>
              <div className={styles.specList}>
                <div className={styles.specItem}>
                  <Users className="text-primary" size={20} />
                  <span className="font-bold text-on-surface">{event.maxPlayers} Player Slots</span>
                </div>
                <div className={styles.specItem}>
                  <TrophyIcon className="text-primary" size={20} />
                  <span className="font-bold text-on-surface">{event.skillLevel || 'Competitive'}</span>
                </div>
              </div>
            </div>

            {inviteCode && (isAccepted || isHost) && (
              <div className={styles.inviteBox}>
                <h3 className="font-display text-xl font-black mb-4 flex items-center gap-2">
                  <Ticket size={20} /> Invite Friends
                </h3>
                <div className={styles.codeBox}>
                  <span className="text-xl font-black tracking-widest">{inviteCode}</span>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '8px', marginLeft: '8px' }}
                    onClick={() => {
                      navigator.clipboard.writeText(inviteCode);
                      toast.success('Invite code copied!');
                    }}
                  >
                    <Copy size={18} />
                  </button>
                </div>
                <Link
                  href={`/join/${inviteCode}`}
                  className="text-sm font-bold text-primary mt-3 block"
                >
                  Share join link →
                </Link>
              </div>
            )}

            {!isAccepted && !isHost && user && (
              <div className={styles.inviteBox}>
                <h3 className="font-display text-lg font-black mb-3">Have an invite code?</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="Enter code"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                    style={{
                      flex: 1, padding: '12px', borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-default)', fontFamily: 'inherit', fontWeight: 700,
                    }}
                  />
                  <button className="btn btn-primary" onClick={handleJoinByCode}>Join</button>
                </div>
              </div>
            )}

            {isAccepted && isMatchPast && rateablePlayers.length > 0 && (
              <button
                className="btn btn-ghost w-full py-4 font-black flex items-center justify-center gap-2"
                onClick={() => setShowRateModal(true)}
              >
                <Star size={20} /> Rate Players
              </button>
            )}

            <div className={styles.sidebarActions}>
              <button className={styles.sideAction} onClick={handleShare}>
                <Share2 size={20} /> Share Match
              </button>
              <button className={styles.sideAction}>
                <ShieldCheck size={20} /> Verified Arena
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Floating Join Button for Mobile/Scrolled State */}
      <motion.div 
        style={{ scale: showFloatingBtn, opacity: showFloatingBtn }}
        className={styles.floatingAction}
      >
        <div className="flex items-center justify-between gap-6 w-full max-w-md bg-surface-container-high border-1 border-primary/20 p-4 rounded-3xl shadow-2xl glass">
          <div className="pl-4">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Starting from</p>
            <p className="text-xl font-black text-primary">₹{event.price || 0}<small className="text-sm opacity-60">/person</small></p>
          </div>
          <button 
            className="btn btn-primary px-10 py-4 font-black rounded-2xl"
            onClick={isAccepted || isPendingApproval ? undefined : handleJoin}
            disabled={joining || isPendingApproval || isAccepted || spotsLeft <= 0}
          >
            {joining ? '...' : isPendingApproval ? 'PENDING' : isAccepted ? 'JOINED' : 'JOIN NOW'}
          </button>
        </div>
      </motion.div>

      {showRateModal && event.booking && (
        <RatePlayersModal
          match={{
            bookingId: typeof event.booking === 'object' ? event.booking._id : event.booking,
            sport: event.sport,
            title: event.title,
            venueName: event.venue?.name,
            date: event.date,
            startTime: event.startTime,
            endTime: event.endTime,
          }}
          players={rateablePlayers}
          currentUserId={user?._id || ''}
          onClose={() => setShowRateModal(false)}
        />
      )}
    </div>
  );
}

export default function EventDetailPage() {
  return (
    <div className="page-layout">
      <EventDetailContent />
    </div>
  );
}
