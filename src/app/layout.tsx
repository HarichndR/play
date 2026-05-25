import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/contexts/AuthContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Playo — Book Sports Venues | Pickleball, Badminton, Cricket & Volleyball',
  description:
    'Discover and book premium sports venues near you. Pickleball, Badminton, Box Cricket, and Volleyball courts available. Invite friends, track your game stats, and compete on leaderboards.',
  keywords: 'sports booking, pickleball, badminton, box cricket, volleyball, sports venue, court booking India',
  openGraph: {
    title: 'Playo — Book Sports Venues',
    description: 'Book sports venues, invite friends, and track your game stats.',
    type: 'website',
  },
};

import { ThemeProvider } from '@/contexts/ThemeContext';
import LayoutWrapper from '@/components/layout/LayoutWrapper';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        {/* Active Modernist Design System Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
        {/* Razorpay checkout script */}
        <script src="https://checkout.razorpay.com/v1/checkout.js" async />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <LayoutWrapper>{children}</LayoutWrapper>
          </AuthProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-default)',
                borderRadius: '16px',
                fontSize: '0.9rem',
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
