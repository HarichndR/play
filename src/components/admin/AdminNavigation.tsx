'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { 
  LayoutDashboard, 
  Building2, 
  Calendar, 
  Users, 
  BarChart3, 
  Settings, 
  Trophy,
  LogOut,
  Map,
  ChevronRight,
  Menu,
  Shield,
  Image as ImageIcon
} from 'lucide-react';
import styles from './AdminNav.module.css';
import { motion } from 'framer-motion';
import ThemeToggle from '../shared/ThemeToggle';

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/venues', label: 'Arenas', icon: Building2 },
  { href: '/admin/bookings', label: 'Bookings', icon: Calendar },
  { href: '/admin/sports', label: 'Sports', icon: Trophy },
  { href: '/admin/users', label: 'Athletes', icon: Users },
  { href: '/admin/staff', label: 'Staff', icon: Shield },
  { href: '/admin/cities', label: 'Cities', icon: Map },
  { href: '/admin/gallery', label: 'Gallery', icon: ImageIcon },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
];

export default function AdminNavigation() {
  const pathname = usePathname();
  const { logout, user } = useAuth();

  return (
    <>
      {/* Sidebar - Desktop */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <Link href="/" className={styles.logo}>Playo <span className="text-primary">Admin</span></Link>
        </div>

        <nav className={styles.sidebarNav}>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/admin' && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
              >
                <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                <span>{item.label}</span>
                {isActive && <motion.div layoutId="activePill" className={styles.activePill} />}
              </Link>
            );
          })}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.adminProfile}>
            <div className={styles.avatar}>
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div className={styles.adminInfo}>
              <p className={styles.adminName}>{user?.name || 'Admin'}</p>
              <p className={styles.adminRole}>Super Admin</p>
            </div>
          </div>
          <div className="flex items-center justify-between px-3 py-2 bg-bg-surface/50 rounded-2xl border border-border-subtle">
            <span className="text-[10px] font-black uppercase tracking-widest text-muted">Theme</span>
            <ThemeToggle />
          </div>
          <button className={styles.logoutBtn} onClick={logout}>
            <LogOut size={20} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Bottom Nav - Mobile */}
      <nav className={styles.bottomNav}>
        {NAV_ITEMS.slice(0, 4).map((item) => {
          const isActive = pathname === item.href || (item.href !== '/admin' && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.bottomNavItem} ${isActive ? styles.bottomNavItemActive : ''}`}
            >
              <item.icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button className={styles.bottomNavItem} onClick={() => { /* Toggle drawer */ }}>
          <Menu size={24} />
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
