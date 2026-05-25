'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy, Star, TrendingUp, TrendingDown, Minus,
  MapPin, Download, Crown
} from 'lucide-react';
import api from '@/lib/api';
import styles from './leaderboard.module.css';

import NextImage from 'next/image';

interface Player {
  _id: string;
  name: string;
  avatar?: string;
  skillLevel?: string;
  city?: string;
  rating?: { overall?: number };
  stats?: { totalMatches?: number };
}

interface City {
  _id: string;
  name: string;
}

const SPORTS = [
  { id: '', label: 'All Sports' },
  { id: 'pickleball', label: 'Pickleball' },
  { id: 'badminton', label: 'Badminton' },
  { id: 'box_cricket', label: 'Box Cricket' },
  { id: 'volleyball', label: 'Volleyball' },
];

const PERIODS = [
  { id: 'all', label: 'All Time' },
  { id: 'month', label: 'This Month' },
  { id: 'week', label: 'This Week' },
];

const RANK_COLORS = ['var(--warning-soft, #ffdea8)', '#E1E3E4', '#956A0033'];

function TrendIcon({ rank }: { rank: number }) {
  if (rank <= 1) return <TrendingUp size={20} style={{ color: 'var(--color-primary)' }} />;
  if (rank === 2) return <Minus size={20} style={{ color: 'var(--text-muted)' }} />;
  return <TrendingDown size={20} style={{ color: 'var(--color-danger)' }} />;
}

function RankBadge({ rank }: { rank: number }) {
  const isTop = rank <= 3;
  return (
    <span style={{
      width: 32, height: 32, borderRadius: '50%', display: 'inline-flex',
      alignItems: 'center', justifyContent: 'center',
      background: isTop ? 'var(--color-primary-soft)' : 'var(--bg-surface)',
      color: isTop ? 'var(--color-primary)' : 'var(--text-secondary)',
      fontWeight: 800, fontSize: '0.9rem',
      flexShrink: 0,
      border: isTop ? '1px solid var(--color-primary-glow)' : '1px solid var(--border-default)'
    }}>
      {rank === 1 ? <Crown size={16} fill="currentColor" /> : rank}
    </span>
  );
}

export default function LeaderboardPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [sport, setSport] = useState('');
  const [period, setPeriod] = useState('all');
  const [city, setCity] = useState('');
  const [cityLabel, setCityLabel] = useState('All Cities');

  useEffect(() => {
    api.get('/cities').then(({ data }) => {
      setCities(data.cities || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ period, limit: '50' });
    if (sport) params.append('sport', sport);
    if (city) params.append('city', city);
    api.get(`/users/leaderboard?${params}`)
      .then(({ data }) => setPlayers(data.leaderboard || []))
      .catch(() => setPlayers([]))
      .finally(() => setTimeout(() => setLoading(false), 0));
  }, [sport, period, city]);

  const top1 = players[0];
  const rest = players.slice(1);

  return (
    <div className={styles.page}>
      <div className={styles.container}>

        {/* ── Hero + Filters ─────────────────── */}
        <section className={styles.heroRow}>
          <div className={styles.heroLeft}>
            <h1 className={styles.displayTitle}>Global Rankings</h1>
            <p className={styles.displaySub}>
              Compete with the elite athletes in the country. Track your progress, climb the ranks, and earn your spot among the champions.
            </p>

            {/* Filter chips */}
            <div className={styles.filterChips}>
              {/* Region */}
              <div className={styles.filterChip}>
                <MapPin size={16} className={styles.chipIcon} />
                <div className={styles.chipCol}>
                  <span className={styles.chipLabel}>Region</span>
                  <select
                    className={styles.chipSelect}
                    value={city}
                    onChange={e => {
                      setCity(e.target.value);
                      const opt = cities.find((c: City) => c._id === e.target.value);
                      setCityLabel(opt ? opt.name : 'All Cities');
                    }}
                  >
                    <option value="">All Cities</option>
                    {cities.map((c: City) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Sport */}
              <div className={styles.filterChip}>
                <Trophy size={16} className={styles.chipIcon} />
                <div className={styles.chipCol}>
                  <span className={styles.chipLabel}>Sport</span>
                  <select className={styles.chipSelect} value={sport} onChange={e => setSport(e.target.value)}>
                    {SPORTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              {/* Period */}
              <div className={styles.filterChip}>
                <Star size={16} className={styles.chipIcon} />
                <div className={styles.chipCol}>
                  <span className={styles.chipLabel}>Period</span>
                  <select className={styles.chipSelect} value={period} onChange={e => setPeriod(e.target.value)}>
                    {PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Top Athlete Hero Card */}
          {top1 && !loading && (
            <motion.div
              className={styles.heroCard}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
            >
              <div className={styles.heroBadge}>
                <Crown size={14} /> Top Rated
              </div>

              <div className={styles.heroImageWrapper}>
                {top1.avatar
                  ? <NextImage src={top1.avatar} alt={top1.name} fill sizes="(max-width: 1024px) 100vw, 400px" style={{ objectFit: 'cover' }} className={styles.heroImage} />
                  : <div className={styles.heroAvatar}>{top1.name?.charAt(0)}</div>
                }
                <div className={styles.heroImageOverlay}>
                  <div className={styles.heroImageLabel}>Champion of the Season</div>
                  <div className={styles.heroImageName}>{top1.name}</div>
                </div>
              </div>

              <div className={styles.heroStats}>
                <div className={styles.heroStat}>
                  <span className={styles.heroStatValue} style={{ color: 'var(--color-primary)' }}>
                    {top1.rating?.overall?.toFixed(1) || '0.0'}
                  </span>
                  <span className={styles.heroStatLabel}>RATING</span>
                </div>
                <div className={styles.heroStat}>
                  <span className={styles.heroStatValue}>{top1.stats?.totalMatches || 0}</span>
                  <span className={styles.heroStatLabel}>WINS</span>
                </div>
              </div>

              <button className={styles.heroBtn} onClick={() => {}}>
                View Full Profile
              </button>
            </motion.div>
          )}
        </section>

        {/* ── Sport Tabs (scrollable) ──────────── */}
        <div className={styles.sportTabsRow}>
          {SPORTS.map(s => (
            <button
              key={s.id}
              className={`${styles.sportTab} ${sport === s.id ? styles.sportTabActive : ''}`}
              onClick={() => setSport(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* ── Rankings Table ────────────────────── */}
        <section className={styles.tableSection}>
          <div className={styles.tableHeader}>
            <h3 className={styles.tableTitle}>Regional Standings</h3>
            <button className={styles.exportBtn}>
              <Download size={16} /> Export Rankings
            </button>
          </div>

          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr className={styles.tableHead}>
                  <th className={styles.th}>Rank</th>
                  <th className={styles.th}>Athlete</th>
                  <th className={`${styles.th} ${styles.thCenter}`}>Rating</th>
                  <th className={`${styles.th} ${styles.thCenter}`}>Wins</th>
                  <th className={`${styles.th} ${styles.thRight}`}>Trend</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5}>
                        <div className="skeleton" style={{ height: 64, margin: '4px 0', borderRadius: 12 }} />
                      </td>
                    </tr>
                  ))
                ) : players.length > 0 ? (
                  players.map((player, i) => (
                    <motion.tr
                      key={player._id}
                      className={styles.tableRow}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                    >
                      <td className={styles.td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <RankBadge rank={i + 1} />
                          {i === 0 && <Crown size={16} style={{ color: 'var(--color-primary)' }} fill="var(--color-primary)" />}
                        </div>
                      </td>
                      <td className={styles.td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                          <div className={styles.playerAvatar} style={{ position: 'relative' }}>
                            {player.avatar
                              ? <NextImage src={player.avatar} alt={player.name} fill sizes="44px" style={{ objectFit: 'cover' }} />
                              : player.name?.charAt(0)}
                          </div>
                          <div>
                            <div className={styles.playerName}>{player.name}</div>
                            <div className={styles.playerMeta}>
                              {player.skillLevel || 'Member'} {player.city ? `• ${player.city}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className={`${styles.td} ${styles.tdCenter}`}>
                        <span className={styles.ratingBadge}>
                          <Star size={12} fill="currentColor" />
                          {player.rating?.overall?.toFixed(1) || '0.0'}
                        </span>
                      </td>
                      <td className={`${styles.td} ${styles.tdCenter}`} style={{ fontWeight: 700 }}>
                        {player.stats?.totalMatches || 0}
                      </td>
                      <td className={`${styles.td} ${styles.tdRight}`}>
                        <TrendIcon rank={i + 1} />
                      </td>
                    </motion.tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '80px 24px' }}>
                      <div style={{ opacity: 0.3, marginBottom: 16 }}>
                        <Trophy size={48} style={{ margin: '0 auto', display: 'block' }} />
                      </div>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, marginBottom: 8 }}>No rankings yet</h3>
                      <p style={{ color: 'var(--on-surface-variant)' }}>Be the first to dominate the court!</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Pagination Footer */}
            <div className={styles.tablePagination}>
              <span className={styles.paginationLabel}>
                Showing 1–{Math.min(players.length, 50)} of {players.length} results
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className={styles.pageBtn} disabled>Previous</button>
                <button className={`${styles.pageBtn} ${styles.pageBtnPrimary}`}>Next</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
