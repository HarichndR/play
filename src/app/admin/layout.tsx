'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import AdminNavigation from '@/components/admin/AdminNavigation';
import styles from './admin.module.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      router.replace('/auth/login');
    }
  }, [user, isAdmin, loading, router]);

  if (loading || !user || !isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="skeleton h-20 w-20 rounded-full" />
      </div>
    );
  }

  return (
    <div className={styles.adminLayout}>
      <AdminNavigation />
      <main className={styles.adminMain}>
        {children}
      </main>
    </div>
  );
}
