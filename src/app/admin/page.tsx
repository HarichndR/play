'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import styles from './admin.module.css';
import { 
  Building2, 
  Calendar, 
  Users, 
  IndianRupee, 
  PlusCircle, 
  Map, 
  BarChart3, 
  UserCog, 
  Download, 
  Plus 
} from 'lucide-react';

function AdminDashboardContent() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({ venues: 0, bookings: 0, users: 0, revenue: 0 });
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      router.replace('/');
      return;
    }
    if (isAdmin) {
      Promise.all([
        api.get('/bookings?limit=5'),
        api.get('/venues/stats'),
        api.get('/users/stats'),
        api.get('/bookings/revenue'),
      ]).then(([bookRes, venueRes, userRes, revRes]) => {
        setRecentBookings(bookRes.data.bookings || []);
        setStats({
          venues: venueRes.data.stats?.total || 0,
          bookings: bookRes.data.total || 0,
          users: userRes.data.stats?.total || 0,
          revenue: revRes.data.stats?.total || 0,
        });
      }).catch(() => {}).finally(() => setLoadingStats(false));
    }
  }, [user, isAdmin, loading, router]);

  if (loading || loadingStats) {
    return (
      <div style={{ padding: '32px' }}>
        <div className={styles.statsGrid}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.skeleton} style={{ height: '140px' }} />
          ))}
        </div>
      </div>
    );
  }

  const kpis = [
    {
      icon: Building2,
      label: 'Total Venues',
      value: stats.venues,
      trend: '+12% this month',
      trendUp: true,
      href: '/admin/venues',
      accent: false,
    },
    {
      icon: Calendar,
      label: 'Active Bookings',
      value: stats.bookings,
      trend: '+8% this week',
      trendUp: true,
      href: '/admin/bookings',
      accent: false,
    },
    {
      icon: Users,
      label: 'Registered Athletes',
      value: stats.users,
      trend: '+24% this month',
      trendUp: true,
      href: '/admin/users',
      accent: false,
    },
    {
      icon: IndianRupee,
      label: 'Total Revenue (YTD)',
      value: `₹${stats.revenue.toLocaleString('en-IN')}`,
      trend: '+18% YTD',
      trendUp: true,
      href: '/admin/bookings',
      accent: true,
    },
  ];

  const quickActions = [
    { icon: PlusCircle, label: 'Add Venue', href: '/admin/venues/new' },
    { icon: Map, label: 'Manage Cities', href: '/admin/cities' },
    { icon: BarChart3, label: 'Analytics', href: '/admin/analytics' },
    { icon: UserCog, label: 'User Roles', href: '/admin/users' },
  ];

  const getStatusClass = (status: string) => {
    if (status === 'confirmed') return styles.badgeConfirmed;
    if (status === 'pending') return styles.badgePending;
    if (status === 'cancelled') return styles.badgeCancelled;
    return styles.badgeNeutral;
  };

  return (
    <div style={{ padding: '32px 32px 120px' }}>
      {/* Page Header */}
      <div className={styles.pageHeaderRow} style={{ marginBottom: '32px' }}>
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>Admin Overview</h1>
          <p className={styles.pageSubtitle}>
            Manage venues, monitor bookings, and analyze platform performance.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className={styles.btnGhost}>
            <Download size={16} className="text-secondary" /> Export Report
          </button>
          <Link href="/admin/venues/new" className={styles.btnPrimary}>
            <Plus size={16} /> New Venue
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className={styles.statsGrid}>
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              href={kpi.href}
              className={`${styles.statCard} ${kpi.accent ? styles.statCardAccent : ''}`}
              style={{ textDecoration: 'none' }}
            >
              {kpi.accent && <div className={styles.statCardAccentDeco} />}
              <div className={styles.statCardTop}>
                <div className={styles.statCardIcon}
                  style={kpi.accent ? { background: 'rgba(255,255,255,0.2)', color: 'var(--bg-card)' } : {}}
                >
                  <Icon size={20} />
                </div>
                <span className={`${styles.statCardTrend} ${kpi.trendUp ? styles.statCardTrendUp : styles.statCardTrendDown}`}>
                  {kpi.trend}
                </span>
              </div>
              <div>
                <p className={styles.statCardLabel}>{kpi.label}</p>
                <p className={styles.statCardValue}>{kpi.value}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Dashboard Grid: Quick Actions + Recent Bookings */}
      <div className={styles.dashGrid}>
        {/* Left: Quick Actions */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Quick Actions</h3>
          </div>
          <div style={{ padding: '20px' }}>
            <div className={styles.quickActionsGrid}>
              {quickActions.map((qa) => {
                const Icon = qa.icon;
                return (
                  <Link key={qa.label} href={qa.href} className={styles.quickActionBtn} style={{ textDecoration: 'none' }}>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '32px' }}>
                      <Icon size={24} className="text-primary" />
                    </span>
                    <span>{qa.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* System Health */}
            <div style={{ marginTop: '24px' }}>
              <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                System Health
              </p>
              <div style={{ background: 'var(--bg-surface)', borderRadius: '8px', padding: '12px', border: '1px solid #e7eeff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '16px', color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>API Status</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--color-primary)', fontWeight: 500 }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-primary)', display: 'inline-block' }} />
                    Operational
                  </span>
                </div>
                <div className={styles.healthBar}>
                  <div className={styles.healthBarFill} style={{ width: '100%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Recent Bookings Table */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Recent Bookings</h3>
            <Link href="/admin/bookings" className={styles.sectionLink}>View All</Link>
          </div>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Athlete</th>
                  <th>Venue</th>
                  <th>Date/Time</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.length > 0 ? recentBookings.map((b) => (
                  <tr key={b._id} className={styles.tableRow}>
                    <td style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      #{b._id.slice(-6).toUpperCase()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className={styles.avatarCircle}>
                          {b.bookedBy?.name?.charAt(0) || '?'}
                        </div>
                        <span>{b.bookedBy?.name || '–'}</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 500 }}>{b.venue?.name || '–'}</td>
                    <td style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                      {b.date ? new Date(b.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '–'}
                      {b.startTime ? ` @ ${b.startTime}` : ''}
                    </td>
                    <td>
                      <span className={`${styles.badge} ${getStatusClass(b.status)}`}>
                        {b.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>
                      ₹{b.totalAmount?.toLocaleString('en-IN')}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)' }}>
                      No recent bookings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return <AdminDashboardContent />;
}
