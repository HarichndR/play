'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, MapPin, Users, User } from 'lucide-react';
import styles from './BottomNav.module.css';

export default function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/venues', label: 'Venues', icon: MapPin },
    { href: '/events', label: 'Events', icon: Users },
    { href: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <nav className={styles.bottomNav}>
      <div className={styles.inner}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.href === '/' 
            ? pathname === '/' 
            : pathname.startsWith(item.href);

          return (
            <Link 
              key={item.href} 
              href={item.href} 
              className={`${styles.navItem} ${isActive ? styles.active : ''}`}
            >
              <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
