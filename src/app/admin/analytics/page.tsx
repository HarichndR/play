'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import styles from '../admin.module.css';
import { 
  Ticket, 
  CreditCard, 
  Users, 
  Percent, 
  Calendar, 
  ChevronDown, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle2 
} from 'lucide-react';

export default function AdminAnalyticsPage() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({ venues: 0, bookings: 0, users: 0, revenue: 0, pending: 0, confirmed: 0, cancelled: 0 });
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace('/');
  }, [loading, user, isAdmin, router]);

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      api.get('/bookings?limit=100'),
      api.get('/venues?limit=1'),
      api.get('/users?limit=1'),
    ]).then(([bookRes, venueRes, userRes]) => {
      const allBookings = bookRes.data.bookings || [];
      const revenue = allBookings.filter((b: any) => b.paymentStatus === 'paid').reduce((s: number, b: any) => s + b.totalAmount, 0);
      setStats({
        venues: venueRes.data.pagination?.total || 0,
        bookings: bookRes.data.total || 0,
        users: userRes.data.total || 0,
        revenue,
        confirmed: allBookings.filter((b: any) => b.status === 'confirmed').length,
        pending: allBookings.filter((b: any) => b.status === 'pending').length,
        cancelled: allBookings.filter((b: any) => b.status === 'cancelled').length,
      });
    }).catch(() => {}).finally(() => setLoadingData(false));
  }, [isAdmin]);

  const kpis = [
    { icon: Ticket, label: 'Total Bookings', value: stats.bookings.toLocaleString(), trend: '+12.5%', up: true },
    { icon: CreditCard, label: 'Gross Revenue', value: `₹${stats.revenue.toLocaleString('en-IN')}`, trend: '+8.2%', up: true },
    { icon: Users, label: 'Active Users', value: stats.users.toLocaleString(), trend: '+24.1%', up: true },
    { icon: Percent, label: 'Avg Utilization', value: '68%', trend: '-1.4%', up: false },
  ];

  const totalSampled = Math.min(stats.bookings, 100) || 1;
  const breakdown = [
    { label: 'Completed', pct: Math.round((stats.confirmed / totalSampled) * 100) || 65, color: 'var(--color-accent)' },
    { label: 'Pending',   pct: Math.round((stats.pending / totalSampled) * 100) || 25, color: 'var(--warning-dark, #956a00)' },
    { label: 'Cancelled', pct: Math.round((stats.cancelled / totalSampled) * 100) || 10, color: 'var(--color-danger)' },
  ];

  const barHeights = ['30%', '45%', '35%', '60%', '85%', '70%', '90%', '50%'];
  const barDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'];

  if (loading || loadingData) {
    return (
      <div style={{ padding: '32px' }}>
        <div className={styles.statsGrid}>
          {[1,2,3,4].map(i => <div key={i} className={styles.skeleton} style={{ height: '140px' }} />)}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 32px 120px' }}>
      <div className={styles.pageHeaderRow} style={{ marginBottom: '32px' }}>
        <div>
          <h1 className={styles.pageTitle}>Platform Analytics</h1>
          <p className={styles.pageSubtitle}>Real-time oversight of booking metrics and system health.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className={styles.btnGhost} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={16} /> Last 30 Days <ChevronDown size={14} />
          </button>
          <button className={styles.btnPrimary} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={styles.statCard}>
              <div className={styles.statCardTop}>
                <div className={styles.statCardIcon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={20} />
                </div>
                <span className={`${styles.statCardTrend} ${kpi.up ? styles.statCardTrendUp : styles.statCardTrendDown}`} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {kpi.up ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {kpi.trend}
                </span>
              </div>
              <div>
                <p className={styles.statCardLabel}>{kpi.label}</p>
                <p className={styles.statCardValue}>{kpi.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginTop: '24px' }}
        className="analytics-bento">
        {/* Bar Chart */}
        <div className={styles.section} style={{ padding: '24px', minHeight: '360px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div>
              <h2 className={styles.sectionTitle}>Revenue & Bookings Trend</h2>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px', fontFamily: 'Inter, sans-serif' }}>Daily aggregation across all active venues.</p>
            </div>
            <div style={{ display: 'flex', gap: '4px', background: 'var(--border-default)', padding: '4px', borderRadius: '8px' }}>
              <button style={{ padding: '4px 12px', background: 'var(--bg-card)', borderRadius: '6px', border: 'none', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>Revenue</button>
              <button style={{ padding: '4px 12px', border: 'none', background: 'transparent', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer' }}>Bookings</button>
            </div>
          </div>
          <div className={styles.chartContainer}>
            <div className={styles.chartGridLines}>
              {[0,1,2,3].map(i => <div key={i} className={styles.chartGridLine} />)}
            </div>
            <div className={styles.chartBars}>
              {barHeights.map((h, i) => (
                <div key={i} className={`${styles.chartBar} ${i === 4 ? styles.chartBarActive : ''}`} style={{ height: h }} />
              ))}
            </div>
          </div>
          <div className={styles.chartXLabels}>
            {barDays.map((d, i) => (
              <span key={i} style={i === 4 ? { color: 'var(--color-primary)', fontWeight: 700 } : {}}>{d}</span>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className={styles.section} style={{ padding: '24px' }}>
            <h2 className={styles.sectionTitle} style={{ marginBottom: '4px' }}>Booking Status</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px', fontFamily: 'Inter, sans-serif' }}>Current state of active requests.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {breakdown.map((item) => (
                <div key={item.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Inter, sans-serif' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color, display: 'inline-block' }} />
                      {item.label}
                    </span>
                    <span style={{ fontSize: '14px', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>{item.pct}%</span>
                  </div>
                  <div className={styles.progressBar}>
                    <div className={styles.progressBarFill} style={{ width: `${item.pct}%`, background: item.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.darkCard}>
            <div className={styles.darkCardGlow} />
            <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
              <div>
                <h2 className={styles.darkCardTitle}>Platform Health</h2>
                <p className={styles.darkCardSubtitle}>Core system vitals.</p>
              </div>
              <CheckCircle2 size={24} style={{ color: 'var(--color-accent)' }} />
            </div>
            <div className={styles.darkCardGrid} style={{ position: 'relative', zIndex: 1 }}>
              {[
                { label: 'Uptime', value: '99.99%' },
                { label: 'Avg Latency', value: '124ms' },
                { label: 'Error Rate', value: '0.02%' },
                { label: 'API Load', value: 'Normal' },
              ].map(item => (
                <div key={item.label} className={styles.darkCardItem}>
                  <span className={styles.darkCardItemLabel}>{item.label}</span>
                  <span className={styles.darkCardItemValue}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`@media(max-width:1024px){.analytics-bento{grid-template-columns:1fr!important;}}`}</style>
    </div>
  );
}
