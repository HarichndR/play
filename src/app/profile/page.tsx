'use client';
import { useAuth } from '@/contexts/AuthContext';
import styles from './profile.module.css';
import {
  LayoutDashboard,
  BookOpen,
  Calendar,
  Gamepad2,
  LogOut,
  Star,
  Activity,
  Flame,
  Trophy,
  Users,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import ProfileMyBookings from '@/components/profile/ProfileMyBookings';
import ProfileMyGames from '@/components/profile/ProfileMyGames';
import ProfileJoinedGames from '@/components/profile/ProfileJoinedGames';

type ProfileTab = 'dashboard' | 'bookings' | 'my-games' | 'joined';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('dashboard');
  const [analytics, setAnalytics] = useState<any>(null);
  const [allSports, setAllSports] = useState<any[]>([]);
  const [userSports, setUserSports] = useState<string[]>(user?.sports || []);
  const [loading, setLoading] = useState(true);
  const [pendingJoinCount, setPendingJoinCount] = useState(0);

  useEffect(() => {
    if (user) {
      setUserSports(user.sports || []);
      Promise.all([
        api.get('/users/analytics'),
        api.get('/sports'),
        api.get('/events/my?hosted=true&limit=30'),
      ])
        .then(([{ data: ad }, { data: sd }, { data: hd }]) => {
          setAnalytics(ad.analytics);
          setAllSports(sd.sports || []);
          const hosted = hd.events || [];
          const pending = hosted.reduce((acc: number, e: any) => {
            return acc + (e.players?.filter((p: any) => p.status === 'pending_host_approval').length || 0);
          }, 0);
          setPendingJoinCount(pending);
        })
        .catch(() => toast.error('Failed to load profile data'))
        .finally(() => setLoading(false));
    }
  }, [user]);

  const toggleSport = async (sportId: string) => {
    const newSports = userSports.includes(sportId)
      ? userSports.filter((id) => id !== sportId)
      : [...userSports, sportId];

    setUserSports(newSports);
    try {
      await api.put('/users/profile', { sports: newSports });
      toast.success('Preferences updated');
    } catch {
      setUserSports(userSports);
      toast.error('Failed to update preferences');
    }
  };

  if (!user) return null;

  const stats = [
    { label: 'MATCHES', value: analytics?.totalMatches || '0', sub: 'Lifetime Total', icon: Activity },
    { label: 'HOURS PLAYED', value: analytics?.totalHours || '0', sub: 'Active Time', icon: Flame },
    { label: 'SKILL LEVEL', value: user.skillLevel?.toUpperCase() || 'BEGINNER', sub: 'Player Mastery', icon: Trophy, accent: true },
    { label: 'RATING', value: user.rating?.overall || '—', sub: 'Community Score', icon: Star },
  ];

  const tabs: { id: ProfileTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'bookings', label: 'My Bookings', icon: Calendar },
    { id: 'my-games', label: 'My Games', icon: Gamepad2 },
    { id: 'joined', label: 'Joined Games', icon: Users },
  ];

  return (
    <main className={styles.profileContainer}>
      <div className="container">
        <div className={styles.profileLayout}>
          <aside className={styles.sidebar}>
            <div className={styles.userCard}>
              <div className={styles.avatarWrapper}>
                <div className={styles.avatarCircle}>
                  <span className={styles.avatarInitial}>{user.name?.charAt(0)}</span>
                </div>
              </div>
              <h2 className={styles.userName}>{user.name}</h2>
              <p className={styles.userEmail}>{user.email}</p>
              <div className={styles.badges}>
                <span className={styles.badge}>{user.role?.toUpperCase()}</span>
                <span className={styles.badge}>{user.skillLevel?.toUpperCase()}</span>
              </div>
            </div>

            <nav className={styles.sideNav}>
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`${styles.navItem} ${activeTab === tab.id ? styles.navItemActive : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <Icon size={20} />
                    {tab.label}
                    {tab.id === 'my-games' && pendingJoinCount > 0 && (
                      <span className={styles.navBadge}>{pendingJoinCount}</span>
                    )}
                  </button>
                );
              })}
              <div className={styles.navDivider} />
              <button type="button" className={styles.logoutBtn} onClick={logout}>
                <LogOut size={20} /> Log Out
              </button>
            </nav>
          </aside>

          <section className={styles.mainContent}>
            {activeTab === 'dashboard' && (
              <>
                <div className={styles.contentHeader}>
                  <h1 className={styles.title}>Performance Analytics</h1>
                  <p className={styles.subtitle}>Personalized insights based on your play history.</p>
                </div>

                {loading ? (
                  <div className={styles.tabSkeleton}>
                    <div className="skeleton" style={{ height: '120px' }} />
                  </div>
                ) : (
                  <>
                    <div className={styles.statsGrid}>
                      {stats.map((stat, i) => {
                        const Icon = stat.icon;
                        return (
                          <div key={i} className={styles.statCard}>
                            <p className={styles.statLabel}>{stat.label}</p>
                            <h3 className={`${styles.statValue} ${stat.accent ? styles.statValueAccent : ''}`}>
                              {stat.value}
                            </h3>
                            <p className={styles.statSub}>{stat.sub}</p>
                          </div>
                        );
                      })}
                    </div>

                    <div className={styles.recentSection}>
                      <h3 className={styles.sectionTitle}>Sport Preferences</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {allSports.map((s) => {
                          const isInterested = userSports.includes(s.id);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => toggleSport(s.id)}
                              className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                                isInterested
                                  ? 'border-color-primary bg-color-primary-soft text-color-primary'
                                  : 'border-border-default bg-bg-card hover:border-muted'
                              }`}
                            >
                              <span className="text-2xl">{s.emoji}</span>
                              <span className="font-black text-[10px] uppercase tracking-widest">{s.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className={styles.recentSection} style={{ marginTop: '48px' }}>
                      <h3 className={styles.sectionTitle}>Recent Matches</h3>
                      {analytics?.recentBookings?.length > 0 ? (
                        <div className="flex flex-col gap-4">
                          {analytics.recentBookings.map((b: any) => (
                            <div key={b._id} className="p-4 bg-card border rounded-xl flex justify-between items-center">
                              <div>
                                <p className="font-bold">{b.sport?.replace('_', ' ').toUpperCase()}</p>
                                <p className="text-sm text-muted">{new Date(b.date).toLocaleDateString()}</p>
                              </div>
                              <p className="font-bold text-primary">{b.duration} HR</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center bg-surface rounded-xl border border-dashed">
                          <p className="text-muted">No completed matches yet. Start playing!</p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {activeTab === 'bookings' && (
              <>
                <div className={styles.contentHeader}>
                  <h1 className={styles.title}>My Bookings</h1>
                  <p className={styles.subtitle}>
                    Venue court reservations. Bookings stay pending until an admin confirms them.
                  </p>
                </div>
                <ProfileMyBookings />
              </>
            )}

            {activeTab === 'my-games' && (
              <>
                <div className={styles.contentHeader}>
                  <h1 className={styles.title}>My Games</h1>
                  <p className={styles.subtitle}>
                    Matches you host. Approve or decline join requests from other players here.
                  </p>
                </div>
                <ProfileMyGames />
              </>
            )}

            {activeTab === 'joined' && (
              <>
                <div className={styles.contentHeader}>
                  <h1 className={styles.title}>Joined Games</h1>
                  <p className={styles.subtitle}>Community matches you joined as a player.</p>
                </div>
                <ProfileJoinedGames />
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
