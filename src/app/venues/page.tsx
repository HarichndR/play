'use client';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import VenueCard from '@/components/venue/VenueCard';
import api from '@/lib/api';
import styles from './venues.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import { useInfiniteScroll } from '@/lib/useInfiniteScroll';
import { 
  Search, 
  SlidersHorizontal, 
  X,
  Star,
  LayoutGrid,
  Target,
  Zap,
  Trophy,
  CircleDot
} from 'lucide-react';

const SORT_OPTIONS = [
  { value: '', label: 'Featured First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
];

function VenuesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [cities, setCities] = useState<any[]>([]);
  const [sports, setSports] = useState<any[]>([]);

  const [filters, setFilters] = useState({
    sport: searchParams?.get('sport') || '',
    city: '',
    minPrice: '',
    maxPrice: '',
    rating: '',
    search: searchParams?.get('search') || '',
  });
  const [sort, setSort] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    document.title = 'Venues | Playo';
    api.get('/cities').then(({ data }) => setCities(data.cities || []));
    api.get('/sports').then(({ data }) => {
      const allSports = [{ id: '', name: 'All Sports', emoji: '🌟' }, ...(data.sports || [])];
      setSports(allSports);
    });
  }, []);

  // Sync filters if URL changes (e.g. from Home page links)
  useEffect(() => {
    const urlSearch = searchParams?.get('search') || '';
    const urlSport = searchParams?.get('sport') || '';
    if (urlSearch !== filters.search || urlSport !== filters.sport) {
      setTimeout(() => {
        setFilters((prev) => ({ 
          ...prev, 
          search: urlSearch,
          sport: urlSport
        }));
      }, 0);
    }
  }, [searchParams]);

  const fetchVenues = useCallback(async (page: number, limit: number) => {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v); });
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      if (sort) params.append('sort', sort);
      const { data } = await api.get(`/venues?${params.toString()}`);
      return {
        data: data.venues || [],
        hasMore: (data.venues || []).length === limit,
      };
    } catch {
      return { data: [], hasMore: false };
    }
  }, [filters, sort]);

  const { items: venues, loading, hasMore, sentinelRef } = useInfiniteScroll({
    fetchData: fetchVenues,
    dependencies: [filters, sort],
  });

  const updateFilter = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="container" style={{ paddingTop: '64px' }}>
      {/* Header */}
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Find <span className="text-gradient">Sports Venues</span></h1>
          <p className={styles.subtitle}>{venues.length} active venues loaded</p>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.sortWrapper}>
            <span className={styles.sortLabel}>Sort By:</span>
            <select className={styles.minimalSelect} value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <button className={styles.filterBtn} onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal size={18} /> 
            <span>Filters</span>
          </button>
        </div>
      </header>

      {/* Toolbar */}
      <div className={styles.toolBar}>
        <div className={styles.searchBox}>
          <Search className={styles.searchIcon} size={20} />
          <input 
            type="text" 
            placeholder="Search by venue name or location..." 
            className={styles.searchInput}
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
          />
        </div>
        <div className={styles.sportTabs}>
          {sports.map((s) => (
            <button
              key={s.id}
              className={`${styles.sportTab} ${filters.sport === s.id ? styles.sportTabActive : ''}`}
              onClick={() => updateFilter('sport', s.id)}
            >
              <span className="text-lg">{s.emoji || '🏅'}</span>
              <span>{s.name || s.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {venues.length > 0 ? (
        <>
          <div className={styles.venueGrid}>
            {venues.map((venue: any) => (
              <VenueCard key={venue._id} venue={venue} />
            ))}
          </div>
          {(hasMore || loading) && (
            <div ref={sentinelRef} className="spinner-container">
              <CircleDot className="spinner" size={32} />
            </div>
          )}
        </>
      ) : loading ? (
        <div className={styles.venueGrid}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: '420px', borderRadius: '24px' }} />
          ))}
        </div>
      ) : (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <Search size={48} />
          </div>
          <h3 className="text-3xl font-black">No venues found</h3>
          <p className={styles.subtitle}>Try adjusting your search or filters to find more results.</p>
        </div>
      )}

      {/* Filters Sidebar */}
      <AnimatePresence>
        {filtersOpen && (
          <div className="modal-overlay" onClick={() => setFiltersOpen(false)}>
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className={styles.filterSidebar} 
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.filterHeader}>
                <h2 className="font-display text-2xl font-black">Refine Search</h2>
                <button className={styles.closeBtn} onClick={() => setFiltersOpen(false)}><X size={32} /></button>
              </div>

              <div className={styles.filterSection}>
                <label className={styles.filterLabel}>City</label>
                <select className="select w-full" value={filters.city} onChange={(e) => updateFilter('city', e.target.value)}>
                  <option value="">Any City</option>
                  {cities.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                </select>
              </div>

              <div className={styles.filterSection}>
                <label className={styles.filterLabel}>Price Range (₹/hr)</label>
                <div className={styles.priceInputs}>
                  <input type="number" className={styles.priceInput} placeholder="Min" value={filters.minPrice} onChange={(e) => updateFilter('minPrice', e.target.value)} />
                  <span className="opacity-40">—</span>
                  <input type="number" className={styles.priceInput} placeholder="Max" value={filters.maxPrice} onChange={(e) => updateFilter('maxPrice', e.target.value)} />
                </div>
              </div>

              <div className={styles.filterSection}>
                <label className={styles.filterLabel}>Minimum Rating</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {['4', '3', '2'].map((r) => (
                    <button 
                      key={r}
                      className={`btn ${filters.rating === r ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => updateFilter('rating', r)}
                    >
                      <Star size={14} fill={filters.rating === r ? 'white' : 'currentColor'} />
                      <span>{r}+ Stars</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.filterFooter}>
                <button className="btn btn-primary w-full py-4 text-lg" onClick={() => setFiltersOpen(false)}>Apply Filters</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function VenuesPage() {
  return (
    <Suspense fallback={<div style={{ paddingTop: '100px', textAlign: 'center' }}>Loading...</div>}>
      <VenuesContent />
    </Suspense>
  );
}
