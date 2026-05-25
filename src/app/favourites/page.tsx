'use client';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/layout/Navbar';
import VenueCard from '@/components/venue/VenueCard';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Search, Ghost } from 'lucide-react';

function FavouritesContent() {
  const { user } = useAuth();
  const [savedVenues, setSavedVenues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      api.get('/venues/favourites')
        .then(({ data }) => setSavedVenues(data.venues || []))
        .catch(() => setSavedVenues([]))
        .finally(() => setLoading(false));
    } else {
      setTimeout(() => setLoading(false), 0);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="empty-state" style={{ paddingTop: '120px' }}>
        <div className="empty-state-icon"><Heart size={48} className="mx-auto" /></div>
        <h3 className="font-display text-2xl">Sign In Required</h3>
        <p className="text-on-surface-variant">Please sign in to view your collection of favourite arenas.</p>
        <Link href="/auth/login" className="btn btn-primary mt-6">Sign In Now</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '64px', paddingBottom: '100px' }}>
      <div className="mb-12">
        <h1 className="font-display text-5xl font-black tracking-tighter flex items-center gap-4">
          Saved <span className="text-gradient">Venues</span>
        </h1>
        <p className="text-on-surface-variant text-lg mt-2">Your curated collection of premium sports destinations</p>
      </div>
      
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: '400px', borderRadius: 'var(--radius-2xl)' }} />
          ))}
        </div>
      ) : savedVenues.length > 0 ? (
        <motion.div 
          initial="hidden"
          animate="visible"
          variants={{
            visible: { transition: { staggerChildren: 0.1 } }
          }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {savedVenues.map((venue) => (
            <motion.div 
              key={venue._id}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0 }
              }}
            >
              <VenueCard venue={venue} />
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card text-center" 
          style={{ padding: '100px 40px', background: 'var(--surface-low)', border: '2px dashed var(--outline-variant)' }}
        >
          <div className="flex justify-center mb-6">
            <Ghost size={64} className="text-on-surface-variant opacity-50" />
          </div>
          <h3 className="font-display text-3xl font-black mb-2">Your list is empty</h3>
          <p className="text-on-surface-variant text-lg max-w-md mx-auto">
            You haven't saved any venues to your favourites yet. Tap the heart icon on any venue to add it here.
          </p>
          <Link href="/venues" className="btn btn-primary mt-10 px-10 py-4 flex items-center justify-center gap-2 w-fit mx-auto">
            <Search size={20} /> Discover Venues
          </Link>
        </motion.div>
      )}
    </div>
  );
}

export default function FavouritesPage() {
  return (
    <div className="page-layout">
      <FavouritesContent />
    </div>
  );
}
