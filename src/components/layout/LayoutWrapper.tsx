'use client';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import Footer from './Footer';

import BottomNav from './BottomNav';
import PostMatchRatingPopup from '@/components/events/PostMatchRatingPopup';

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  return (
    <>
      {!isAdminRoute && <Navbar />}
      <div className={isAdminRoute ? '' : 'page-wrapper'}>
        {children}
        {!isAdminRoute && <Footer />}
      </div>
      {!isAdminRoute && <BottomNav />}
      {!isAdminRoute && <PostMatchRatingPopup />}
    </>
  );
}
