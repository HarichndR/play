'use client';
import { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import styles from './Navbar.module.css';
import { Search, Moon, Sun, User, LayoutDashboard, Calendar, LogOut, Menu, X, Bell } from 'lucide-react';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from '../shared/ThemeToggle';

function NavSearch() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(searchParams.get('search') || '');

  const handleSearch = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      router.push(`/venues?search=${encodeURIComponent(query)}`);
    }
  };

  return (
    <div className={styles.navSearch}>
      <Search className={styles.navSearchIcon} size={18} />
      <input
        type="text"
        placeholder="Search venues..."
        className={styles.navSearchInput}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleSearch}
      />
    </div>
  );
}

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    api.get('/notifications/unread-count')
      .then(({ data }) => setUnreadCount(data.count || 0))
      .catch(() => setUnreadCount(0));
  }, [user, pathname]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => { setTimeout(() => setMobileOpen(false), 0); }, [pathname]);

  const navLinks = [
    { href: '/venues', label: 'Explore Venues' },
    { href: '/events', label: 'Join Matches' },
    { href: '/gallery', label: 'Highlights' },
    { href: '/leaderboard', label: 'Leaderboard' },
  ];

  const isHome = pathname === '/';

  return (
    <>
      <nav className={`${styles.navbar} ${scrolled ? styles.scrolled : ''} ${isHome ? styles.isHome : ''}`}>
        <div className={`container ${styles.inner}`}>
          {/* Left Side: Logo & Links grouped */}
          <div className={styles.leftSide}>
            {/* Logo */}
            <Link href="/" className={styles.logo}>Playo</Link>

            {/* Desktop Nav Links */}
            <div className={styles.navLinks}>
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`${styles.navLink} ${pathname.startsWith(link.href) ? styles.active : ''}`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Right Side — Desktop */}
          <div className={styles.rightSide}>
            <Suspense fallback={<div />}>
              <NavSearch />
            </Suspense>

            <div className={styles.themeToggleContainer}>
              <ThemeToggle />
            </div>

            {user ? (
              <>
              <Link href="/notifications" className={styles.notifBtn} aria-label="Notifications">
                <Bell size={22} />
                {unreadCount > 0 && (
                  <span className={styles.notifBadge}>{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </Link>
              <div className={styles.profileMenu} ref={profileRef}>
                <button className={styles.profileBtn} onClick={() => setProfileOpen(!profileOpen)}>
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className={styles.avatar} />
                  ) : (
                    <div className={styles.avatarPlaceholder}>{user.name.charAt(0)}</div>
                  )}
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.92, y: 8 }}
                      transition={{ duration: 0.18 }}
                      className={styles.dropdown}
                    >
                      <div className={styles.dropdownHeader}>
                        <p className={styles.userName}>{user.name}</p>
                        <p className={styles.userEmail}>{user.email}</p>
                      </div>
                      <div className={styles.divider} />
                      <Link href="/profile" className={styles.dropdownItem} onClick={() => setProfileOpen(false)}>
                        <User size={16} /> My Profile
                      </Link>
                      <Link href="/bookings" className={styles.dropdownItem} onClick={() => setProfileOpen(false)}>
                        <Calendar size={16} /> Bookings
                      </Link>
                      <Link href="/notifications" className={styles.dropdownItem} onClick={() => setProfileOpen(false)}>
                        <Bell size={16} /> Notifications
                        {unreadCount > 0 && <span className={styles.notifBadgeSmall}>{unreadCount}</span>}
                      </Link>
                      {isAdmin && (
                        <Link href="/admin" className={styles.dropdownItem} onClick={() => setProfileOpen(false)}>
                          <LayoutDashboard size={16} /> Admin Panel
                        </Link>
                      )}
                      <div className={styles.divider} />
                      <button className={styles.logoutBtn} onClick={() => { logout(); setProfileOpen(false); }}>
                        <LogOut size={16} /> Log Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              </>
            ) : (
              <Link href="/auth/login" className="btn btn-primary">Sign In</Link>
            )}

            {/* Mobile Hamburger */}
            <button
              className={styles.hamburger}
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={24} />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className={styles.mobileOverlay}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              className={styles.mobileDrawer}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.28 }}
            >
              {/* Drawer Header */}
              <div className={styles.drawerHeader}>
                <span className={styles.logo}>Playo</span>
                <button onClick={() => setMobileOpen(false)} className={styles.drawerClose}>
                  <X size={28} />
                </button>
              </div>

              {/* Mobile Search */}
              <div className={styles.mobileSearch}>
                <Suspense fallback={<div />}>
                  <NavSearch />
                </Suspense>
              </div>

              {/* Mobile Nav Links */}
              <nav className={styles.mobileNav}>
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`${styles.mobileNavLink} ${pathname.startsWith(link.href) ? styles.mobileNavActive : ''}`}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <div className={styles.drawerDivider} />

              {/* Auth Section */}
              {user ? (
                <div className={styles.drawerAuth}>
                  <div className={styles.drawerUser}>
                    <div className={styles.avatarPlaceholder}>{user.name.charAt(0)}</div>
                    <div>
                      <p className={styles.userName}>{user.name}</p>
                      <p className={styles.userEmail}>{user.email}</p>
                    </div>
                  </div>
                  <Link href="/profile" className={styles.mobileNavLink}><User size={18} /> Profile</Link>
                  <Link href="/bookings" className={styles.mobileNavLink}><Calendar size={18} /> Bookings</Link>
                  <Link href="/notifications" className={styles.mobileNavLink}>
                    <Bell size={18} /> Notifications
                    {unreadCount > 0 && <span className={styles.notifBadgeSmall}>{unreadCount}</span>}
                  </Link>
                  {isAdmin && <Link href="/admin" className={styles.mobileNavLink}><LayoutDashboard size={18} /> Admin</Link>}
                  <button className={styles.logoutBtn} onClick={() => { logout(); setMobileOpen(false); }}>
                    <LogOut size={18} /> Log Out
                  </button>
                </div>
              ) : (
                <div className={styles.drawerAuth}>
                  <Link href="/auth/login" className="btn btn-primary w-full text-center" style={{ display: 'block', textAlign: 'center' }}>
                    Sign In
                  </Link>
                  <Link href="/auth/register" className="btn btn-ghost w-full text-center" style={{ display: 'block', textAlign: 'center', marginTop: '12px' }}>
                    Create Account
                  </Link>
                </div>
              )}

              {/* Theme toggle */}
              <div className={styles.drawerFooter}>
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-black uppercase tracking-widest text-muted">Appearance</span>
                  <ThemeToggle />
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
