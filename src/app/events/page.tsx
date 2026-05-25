'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import styles from './events.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import { useInfiniteScroll } from '@/lib/useInfiniteScroll';
import { 
  Trophy, 
  Users, 
  MapPin, 
  Calendar, 
  ChevronRight, 
  Zap, 
  Target, 
  CircleDot,
  PlusCircle,
  Search,
  Activity,
  ArrowRight,
  Filter,
  Globe
} from 'lucide-react';

const SPORT_ICONS: Record<string, any> = {
  pickleball: Target,
  badminton: Zap,
  box_cricket: Trophy,
  volleyball: CircleDot,
};

export default function EventsPage() {
  const [cities, setCities] = useState<any[]>([]);
  const [availableSports, setAvailableSports] = useState<string[]>([]);
  const [filters, setFilters] = useState({
    sport: '',
    city: 'Pune',
    status: 'upcoming',
    search: ''
  });
  const [searchQuery, setSearchQuery] = useState('');

  // Debounce search query changes
  useEffect(() => {
    const handler = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: searchQuery }));
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    document.title = 'Matches | Playo';
    // Fetch filter data
    Promise.all([
      api.get('/cities'),
      api.get('/sports')
    ]).then(([cRes, sRes]) => {
      setCities(cRes.data.cities || []);
      // Map sports objects to their names
      const sportNames = (sRes.data.sports || []).map((s: any) => s.id);
      setAvailableSports(sportNames);
    });
  }, []);

  const fetchEvents = useCallback(async (page: number, limit: number) => {
    try {
      const params = new URLSearchParams(filters);
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      const { data } = await api.get(`/events?${params.toString()}`);
      return {
        data: data.events || [],
        hasMore: (data.events || []).length === limit,
      };
    } catch {
      return { data: [], hasMore: false };
    }
  }, [filters]);

  const { items: events, loading, hasMore, sentinelRef } = useInfiniteScroll({
    fetchData: fetchEvents,
    dependencies: [filters],
  });

  return (
    <div className="page-layout">
      <div className="container" style={{ paddingTop: '80px', paddingBottom: '120px' }}>
        
        {/* Header Section */}
        <header className={styles.header}>
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className={styles.title}>Open <span className="text-gradient">Matches</span></h1>
            <p className={styles.subtitle}>Join high-intensity matches and find new teammates in your city</p>
          </motion.div>
          <Link href="/events/create">
            <motion.button 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="btn btn-primary px-10 py-5 font-black flex items-center gap-3 shadow-lg hover:translate-y-[-4px]"
              style={{ borderRadius: 'var(--radius-xl)' }}
            >
              <PlusCircle size={24} />
              HOST A MATCH
            </motion.button>
          </Link>
        </header>

        {/* Filters Bar */}
        <div className={`${styles.filterBar} glass`}>
          <div className={styles.filterItem}>
            <Globe size={20} className="text-primary" />
            <select 
              value={filters.city} 
              onChange={(e) => setFilters({...filters, city: e.target.value})}
              className={styles.filterSelect}
            >
              <option value="">All Cities</option>
              {cities.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className={styles.filterDivider} />
          <div className={styles.filterItem}>
            <Activity size={20} className="text-primary" />
            <select 
              value={filters.sport} 
              onChange={(e) => setFilters({...filters, sport: e.target.value})}
              className={styles.filterSelect}
            >
              <option value="">All Sports</option>
              {availableSports.map(s => <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>)}
            </select>
          </div>
          <div className={styles.filterDivider} />
          <div className={styles.filterItem} style={{ flex: 1 }}>
            <Search size={20} className="text-on-surface-variant" />
            <input 
              type="text" 
              placeholder="Search matches..." 
              className={styles.filterInput} 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {events.length > 0 ? (
          <>
            <div className={styles.eventGrid}>
              {events.map((event: any, i) => {
                const SportIcon = SPORT_ICONS[event.sport] || CircleDot;
                return (
                  <motion.div
                    key={event._id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 6) * 0.1 }}
                    className={`${styles.eventCard} card-hover sporty-card`}
                  >
                    <div className={styles.cardHeader}>
                      <div className={styles.sportIconWrapper}>
                        <SportIcon size={32} strokeWidth={2.5} className="text-primary" />
                      </div>
                      <div className={styles.skillBadge}>
                        {event.skillLevel?.toUpperCase() || 'ELITE'}
                      </div>
                    </div>
                    
                    <div className={styles.cardBody}>
                      <h3 className={styles.eventTitle}>{event.title}</h3>
                      <div className={styles.metaStack}>
                        <div className={styles.metaLine}>
                          <Calendar size={18} />
                          <span>{new Date(event.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · {event.startTime}</span>
                        </div>
                        <div className={styles.metaLine}>
                          <MapPin size={18} />
                          <span className="truncate">{event.venue?.name || 'Playo Arena'}</span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.cardFooter}>
                      <div className={styles.attendance}>
                        <div className={styles.avatarStack}>
                          {[1,2,3].map(j => (
                            <div key={j} className={styles.miniAvatar} style={{ zIndex: 10 - j }}>
                              {event.players?.[j-1]?.user?.name?.charAt(0) || 'A'}
                            </div>
                          ))}
                        </div>
                        <span className={styles.slotInfo}>
                          <span className="font-black text-primary">{event.players?.length || 0}</span> / {event.maxPlayers} SLOTS
                        </span>
                      </div>
                      <Link href={`/events/${event._id}`} className={styles.joinBtn}>
                        JOIN <ArrowRight size={18} />
                      </Link>
                    </div>
                  </motion.div>
                );
              })}
            </div>
            {(hasMore || loading) && (
              <div ref={sentinelRef} className="spinner-container">
                <CircleDot className="spinner" size={32} />
              </div>
            )}
          </>
        ) : loading ? (
          <div className={styles.eventGrid}>
            {[1,2,3,4,5,6].map((i) => (
              <div key={i} className="skeleton" style={{ height: '380px', borderRadius: 'var(--radius-2xl)' }} />
            ))}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={styles.emptyState}
          >
            <div className={styles.emptyIconWrapper}>
              <Activity size={64} className="opacity-20" />
            </div>
            <h2 className="text-4xl font-black mb-4">No active matches found</h2>
            <p className="text-xl text-on-surface-variant font-medium">Be the first to host a match in {filters.city || 'your city'}!</p>
            <Link href="/events/create" className="btn btn-ghost mt-8 font-black uppercase tracking-widest">Host a Match Now</Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}
