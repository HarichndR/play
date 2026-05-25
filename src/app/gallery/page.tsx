'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Image as ImageIcon, Video, Plus, Trash2, X, Play, Film, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import NextImage from 'next/image';

interface GalleryItem {
  _id: string;
  title: string;
  description?: string;
  sport: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAt: string;
}

interface GridSlot {
  type: 'media' | 'slogan';
  item?: GalleryItem;
  sloganText?: string;
  height: number;
  offsetY: number;
  tilt: number;
}

const SPORTS = ['all', 'pickleball', 'badminton', 'box_cricket', 'volleyball'];

const SLOGANS = [
  "SWEAT NOW, SHINE LATER.",
  "WINNING IS AN ATTITUDE.",
  "ALL IT TAKES IS ALL YOU GOT.",
  "RISE, REBUILD, RECLAIM.",
  "LIMITS ARE JUST ILLUSIONS.",
  "CHAMPIONS ARE MADE HERE.",
  "NO EXCUSES. JUST RESULTS."
];

export default function GalleryPage() {
  const { user, isAdmin } = useAuth();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [featuredItems, setFeaturedItems] = useState<GalleryItem[]>([]);
  const [galleryRows, setGalleryRows] = useState<GridSlot[][]>([]);
  const [loading, setLoading] = useState(true);
  const [sportFilter, setSportFilter] = useState('all');
  
  // Tinder Stack State
  const [currentIndex, setCurrentIndex] = useState(0);

  // Admin Uploader State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sport, setSport] = useState('pickleball');
  const [mediaFile, setMediaFile] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [uploading, setUploading] = useState(false);

  // Lightbox State
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);

  // Permissions check
  const [isStaff, setIsStaff] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      setTimeout(() => setIsStaff(true), 0);
      return;
    }
    if (user) {
      api.get('/staff').then(({ data }) => {
        const staffRecord = data.staff?.find((s: any) => s.user?._id === user._id && s.isActive);
        if (staffRecord && staffRecord.permissions?.includes('manage_venues')) {
          setTimeout(() => setIsStaff(true), 0);
        }
      }).catch(() => {});
    }
  }, [user, isAdmin]);

  const fetchGallery = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/gallery?sport=${sportFilter}`);
      const fetchedItems: GalleryItem[] = data.items || [];
      setItems(fetchedItems);

      // Featured list for Tinder Deck: top 5 items
      setFeaturedItems(fetchedItems.slice(0, 5));

      // Re-seed random indexes for mosaic layout
      let combined: GridSlot[] = [];
      let sloganIndex = 0;
      fetchedItems.forEach((item, i) => {
        combined.push({
          type: 'media',
          item,
          height: 0,
          offsetY: 0,
          tilt: 0
        });
        if (i > 0 && i % 4 === 0 && sloganIndex < SLOGANS.length) {
          combined.push({
            type: 'slogan',
            sloganText: SLOGANS[sloganIndex++],
            height: 0,
            offsetY: 0,
            tilt: 0
          });
        }
      });

      // Group into dynamic, uneven row chunks (1 to 5 items)
      const tempRows: GridSlot[][] = [];
      let idx = 0;
      const sizePattern = [3, 1, 4, 2, 5, 2, 3];
      let patternIdx = 0;

      while (idx < combined.length) {
        const remaining = combined.length - idx;
        const targetSize = sizePattern[patternIdx % sizePattern.length];
        patternIdx++;
        const size = Math.min(targetSize, remaining);

        const rowItems = combined.slice(idx, idx + size).map(slot => {
          const height = Math.floor(Math.random() * (420 - 280 + 1)) + 280;
          const offsetY = Math.floor(Math.random() * (12 - (-12) + 1)) + -12;
          const tilt = Math.floor(Math.random() * (1.5 - (-1.5) + 1)) + -1.5;
          return {
            ...slot,
            height,
            offsetY,
            tilt
          };
        });

        tempRows.push(rowItems);
        idx += size;
      }
      setGalleryRows(tempRows);

    } catch {
      toast.error('Failed to load gallery highlights');
    } finally {
      setTimeout(() => setLoading(false), 0);
    }
  };

  useEffect(() => {
    document.title = 'Highlights Gallery | Playo';
    fetchGallery();
  }, [sportFilter]);

  // Auto-swipe featured tinder deck
  useEffect(() => {
    if (featuredItems.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % featuredItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [currentIndex, featuredItems]);

  const handleNextCard = () => {
    if (featuredItems.length === 0) return;
    setCurrentIndex(prev => (prev + 1) % featuredItems.length);
  };

  const handlePrevCard = () => {
    if (featuredItems.length === 0) return;
    setCurrentIndex(prev => (prev - 1 + featuredItems.length) % featuredItems.length);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('video/')) {
      setMediaType('video');
    } else {
      setMediaType('image');
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setMediaFile(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !mediaFile) {
      toast.error('Please enter a title and select a highlight file.');
      return;
    }

    setUploading(true);
    try {
      await api.post('/gallery', {
        title,
        description,
        sport,
        media: mediaFile,
        mediaType,
      });
      toast.success('Media highlight uploaded and published successfully!');
      setShowUploadModal(false);
      setTitle('');
      setDescription('');
      setMediaFile(null);
      fetchGallery();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to upload highlight');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteItem = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this highlight?')) return;

    try {
      await api.delete(`/gallery/${id}`);
      toast.success('Highlight removed');
      fetchGallery();
    } catch {
      toast.error('Failed to delete highlight');
    }
  };

  return (
    <div className="page-layout" style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)', overflowX: 'hidden', position: 'relative' }}>
      
      {/* Animated Background Blobs */}
      <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
        {/* Blob 1: Purple Glow */}
        <div style={{
          position: 'absolute',
          top: '-15%',
          left: '-10%',
          width: '60vw',
          height: '60vw',
          maxHeight: '600px',
          maxWidth: '600px',
          background: 'var(--blob-bg-1)',
          filter: 'blur(130px)',
          animation: 'floatBlob1 25s infinite alternate'
        }} />
        
        {/* Blob 2: Cyan Glow */}
        <div style={{
          position: 'absolute',
          bottom: '-10%',
          right: '-10%',
          width: '65vw',
          height: '65vw',
          maxHeight: '700px',
          maxWidth: '700px',
          background: 'var(--blob-bg-2)',
          filter: 'blur(150px)',
          animation: 'floatBlob2 30s infinite alternate-reverse'
        }} />

        {/* Blob 3: Vibrant Pink Glow */}
        <div style={{
          position: 'absolute',
          top: '35%',
          left: '25%',
          width: '50vw',
          height: '50vw',
          maxHeight: '500px',
          maxWidth: '500px',
          background: 'var(--blob-bg-3)',
          filter: 'blur(110px)',
          animation: 'floatBlob3 22s infinite alternate'
        }} />
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes floatBlob1 {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(12%, 18%) scale(1.15); }
          100% { transform: translate(-8%, 10%) scale(0.9); }
        }
        @keyframes floatBlob2 {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-15%, -10%) scale(0.85); }
          100% { transform: translate(10%, -18%) scale(1.1); }
        }
        @keyframes floatBlob3 {
          0% { transform: translate(0, 0) scale(0.95); }
          50% { transform: translate(18%, -12%) scale(1.2); }
          100% { transform: translate(-12%, 8%) scale(0.9); }
        }
      `}} />

      <div className="container" style={{ paddingTop: '100px', paddingBottom: '120px', position: 'relative', zIndex: 1 }}>
        
        {/* HERO SECTION WITH TINDER SWIPEABLE CARD DECK */}
        <div style={{
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: '48px',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '80px',
          paddingBottom: '40px',
          borderBottom: '1px solid var(--border-default)'
        }}>
          {/* Left Column: Heading and info */}
          <div style={{ flex: '1 1 450px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-primary)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', fontSize: '12px', marginBottom: '8px' }}>
              <Sparkles size={16} /> ARENA STORIES
            </div>
            <h1 className="font-display text-5xl lg:text-7xl font-black tracking-tight" style={{ margin: 0, lineHeight: 1.05 }}>
              Epic Match <span className="text-gradient">Highlights</span>
            </h1>
            <p className="text-lg font-medium mt-4 max-w-xl" style={{ color: 'var(--text-muted)' }}>
              Capture the raw intensity. Swipe through historic highlight reels, clutch match points, and active arena moments.
            </p>

            <div style={{ display: 'flex', gap: '16px', marginTop: '32px', flexWrap: 'wrap' }}>
              {isStaff && (
                <button 
                  onClick={() => setShowUploadModal(true)} 
                  className="btn btn-primary font-black py-4 px-6 flex items-center gap-2"
                  style={{ borderRadius: 'var(--radius-xl)', fontSize: '15px' }}
                >
                  <Plus size={20} /> PUBLISH HIGHLIGHT
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Tinder Card Stack */}
          <div style={{
            flex: '1 1 var(--swipe-card-size, 320px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            height: 'calc(var(--swipe-card-size, 320px) + 60px)',
            minWidth: 'var(--swipe-card-size, 320px)'
          }}>
            {featuredItems.length > 0 ? (
              <>
                <div style={{ position: 'relative', width: 'var(--swipe-card-size, 320px)', height: 'var(--swipe-card-size, 320px)' }}>
                  {featuredItems.map((item, idx) => {
                    // Compute absolute stack position relative to currentIndex
                    const stackPos = (idx - currentIndex + featuredItems.length) % featuredItems.length;
                    
                    // Only render top 4 cards
                    if (stackPos >= 4) return null;

                    const scale = 1 - stackPos * 0.05;
                    const translateY = stackPos * 15;
                    const rotate = stackPos === 0 ? 0 : (idx % 2 === 0 ? 4 : -4) * stackPos;
                    const zIndex = 100 - stackPos;

                    return (
                      <motion.div
                        key={item._id}
                        style={{
                          position: 'absolute',
                          width: '100%',
                          height: '100%',
                          borderRadius: '32px',
                          overflow: 'hidden',
                          boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
                          cursor: 'grab',
                          background: '#000',
                          transformOrigin: 'bottom center',
                          zIndex,
                        }}
                        animate={{
                          scale,
                          y: translateY,
                          rotate,
                          opacity: stackPos === 3 ? 0 : 1
                        }}
                        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                        whileTap={{ cursor: 'grabbing' }}
                      >
                        {/* Background Media */}
                        <div style={{ position: 'absolute', inset: 0 }}>
                          {item.mediaType === 'video' ? (
                            <video src={item.mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted autoPlay loop playsInline />
                          ) : (
                            <NextImage src={item.mediaUrl} alt={item.title} fill style={{ objectFit: 'cover' }} />
                          )}
                        </div>

                        {/* Dark Overlay */}
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.2) 60%, rgba(0,0,0,0) 100%)',
                          zIndex: 1
                        }} />

                        {/* Info */}
                        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '24px', zIndex: 2 }}>
                          <span style={{ background: 'var(--color-primary)', color: 'var(--bg-card)', padding: '4px 10px', borderRadius: '9999px', fontSize: '9px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', display: 'inline-block', marginBottom: '8px' }}>
                            {item.sport?.replace('_', ' ')}
                          </span>
                          <h3 className="font-display font-black text-2xl" style={{ color: 'var(--bg-card)', margin: 0 }}>{item.title}</h3>
                        </div>
                      </motion.div>
                    );
                  })}

                  {/* Absolute Glassmorphic Swipe Controls Overlay (Layered safely above cards) */}
                  <button 
                    onClick={handlePrevCard}
                    style={{
                      position: 'absolute',
                      left: '-24px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      zIndex: 200,
                      background: 'rgba(255, 255, 255, 0.12)',
                      backdropFilter: 'blur(16px)',
                      border: '1px solid rgba(255, 255, 255, 0.25)',
                      color: 'var(--bg-card)',
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
                      transition: 'all 0.2s'
                    }}
                    className="hover:scale-110 hover:bg-white hover:text-black active:scale-95 transition-all"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button 
                    onClick={handleNextCard}
                    style={{
                      position: 'absolute',
                      right: '-24px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      zIndex: 200,
                      background: 'rgba(255, 255, 255, 0.12)',
                      backdropFilter: 'blur(16px)',
                      border: '1px solid rgba(255, 255, 255, 0.25)',
                      color: 'var(--bg-card)',
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
                      transition: 'all 0.2s'
                    }}
                    className="hover:scale-110 hover:bg-white hover:text-black active:scale-95 transition-all"
                  >
                    <ChevronRight size={22} />
                  </button>
                </div>
              </>
            ) : (
              <div className="skeleton animate-pulse" style={{ width: '320px', height: '320px', borderRadius: '32px', background: 'var(--bg-card)' }} />
            )}
          </div>
        </div>

        {/* Categories / Filters */}
        <div 
          className="no-scrollbar"
          style={{ 
            display: 'flex', 
            gap: '8px', 
            overflowX: 'auto', 
            whiteSpace: 'nowrap', 
            flexWrap: 'nowrap',
            marginBottom: '48px', 
            borderBottom: '1px solid var(--border-default)', 
            paddingBottom: '16px',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none'
          }}
        >
          {SPORTS.map((s) => (
            <button
              key={s}
              onClick={() => setSportFilter(s)}
              style={{
                background: sportFilter === s ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: sportFilter === s ? 'var(--bg-card)' : 'var(--text-primary)',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '9999px',
                fontWeight: 900,
                fontSize: '13px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                cursor: 'pointer',
                transition: 'all 0.2s',
                flexShrink: 0,
              }}
              className="hover:scale-105 active:scale-95"
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px' }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton animate-pulse" style={{ height: '350px', borderRadius: '24px', background: 'var(--bg-card)' }} />
            ))}
          </div>
        ) : galleryRows.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '32px' }}>
            {galleryRows.map((row, rowIndex) => (
              <div 
                key={rowIndex} 
                style={{ 
                  display: 'flex', 
                  gap: '12px', 
                  flexWrap: 'wrap', 
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  zIndex: 10 + rowIndex
                }}
              >
                {row.map((slot, colIndex) => {
                  const flexBasis = `calc(${100 / row.length}% - ${((row.length - 1) * 12) / row.length}px)`;
                  
                  if (slot.type === 'slogan') {
                    return (
                      <motion.div
                        key={colIndex}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        style={{
                          flex: `1 1 ${flexBasis}`,
                          minWidth: '260px',
                          height: `${slot.height}px`,
                          transform: `translateY(${slot.offsetY}px) rotate(${slot.tilt}deg)`,
                          background: 'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.08) 100%)',
                          backdropFilter: 'blur(12px)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '32px',
                          padding: '32px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          alignItems: 'center',
                          textAlign: 'center',
                          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                          position: 'relative'
                        }}
                      >
                        <h2 className="font-display font-black text-3xl text-gradient" style={{ letterSpacing: '-0.02em', lineHeight: 1.1, margin: 0 }}>
                          {slot.sloganText}
                        </h2>
                      </motion.div>
                    );
                  }

                  const item = slot.item;
                  if (!item) return null;

                  return (
                    <motion.div
                      key={item._id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onClick={() => setActiveItem(item)}
                      style={{
                        flex: `1 1 ${flexBasis}`,
                        minWidth: '260px',
                        height: `${slot.height}px`,
                        transform: `translateY(${slot.offsetY}px) rotate(${slot.tilt}deg)`,
                        background: '#000',
                        borderRadius: '24px',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        position: 'relative',
                        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.4)'
                      }}
                      className="group"
                    >
                      {/* Background Media */}
                      <div style={{ position: 'absolute', inset: 0 }}>
                        {item.mediaType === 'video' ? (
                          <video src={item.mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted autoPlay loop playsInline />
                        ) : (
                          <NextImage src={item.mediaUrl} alt={item.title} fill style={{ objectFit: 'cover', transition: 'transform 0.7s ease' }} className="group-hover:scale-110" />
                        )}
                      </div>

                      {/* Dark Gradient Overlay */}
                      <div style={{ 
                        position: 'absolute', 
                        inset: 0, 
                        background: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0.1) 100%)',
                        zIndex: 1,
                        transition: 'opacity 0.3s'
                      }} className="group-hover:opacity-80" />

                      {/* Top Badges & Controls */}
                      <div style={{ position: 'absolute', top: '20px', left: '20px', right: '20px', display: 'flex', justifyContent: 'space-between', zIndex: 2 }}>
                        <span style={{ background: 'var(--color-primary)', color: 'var(--bg-card)', padding: '6px 14px', borderRadius: '9999px', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                          {item.sport?.replace('_', ' ')}
                        </span>
                        
                        {isStaff && (
                          <button
                            onClick={(e) => handleDeleteItem(item._id, e)}
                            style={{
                              background: 'rgba(239, 68, 68, 0.9)', color: 'var(--bg-card)', border: 'none', padding: '10px', borderRadius: '50%', cursor: 'pointer', pointerEvents: 'auto'
                            }}
                            className="hover:scale-110 active:scale-95 transition-all"
                            title="Delete Highlight"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>

                      {/* Video Play Icon Overlay */}
                      {item.mediaType === 'video' && (
                        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(4px)', color: 'var(--bg-card)', padding: '16px', borderRadius: '50%', zIndex: 2 }}>
                          <Play size={24} fill="#fff" />
                        </div>
                      )}

                      {/* Bottom Text Overlay */}
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '24px', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <h3 className="font-display font-black text-2xl" style={{ margin: 0, color: 'var(--bg-card)', textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}>
                          {item.title}
                        </h3>
                        <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '13px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {item.description || 'No description provided.'}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '96px 0', border: '1px dashed var(--border-default)', borderRadius: '24px', background: 'var(--bg-card)' }}>
            <Film size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
            <h3 className="font-display font-black text-2xl" style={{ margin: 0, marginBottom: '8px' }}>No Arena Highlights Yet</h3>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Be the first to upload match records in this category!</p>
          </div>
        )}

      </div>

      {/* LIGHTBOX MODAL */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              background: 'rgba(5, 5, 8, 0.95)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
              backdropFilter: 'blur(16px)',
            }}
            onClick={() => setActiveItem(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                width: '100%',
                maxWidth: '960px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: '32px',
                overflow: 'hidden',
                boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
                display: 'flex',
                flexDirection: 'column',
                maxHeight: '90vh'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ background: '#000', flex: 1, minHeight: '280px', maxHeight: '55vh', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {activeItem.mediaType === 'video' ? (
                  <video src={activeItem.mediaUrl} controls autoPlay style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                ) : (
                  <NextImage src={activeItem.mediaUrl} alt={activeItem.title} fill style={{ objectFit: 'contain' }} />
                )}
                
                <button
                  onClick={() => setActiveItem(null)}
                  style={{
                    position: 'absolute',
                    top: '20px',
                    right: '20px',
                    background: 'var(--bg-surface)',
                    backdropFilter: 'blur(8px)',
                    color: 'var(--text-primary)',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 20
                  }}
                  className="hover:bg-white hover:text-black transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ padding: '32px', background: 'var(--bg-elevated)', borderTop: '1px solid var(--border-subtle)' }}>
                <span style={{ background: 'var(--color-primary)', color: 'var(--bg-card)', padding: '6px 12px', borderRadius: '9999px', fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'inline-block', marginBottom: '12px' }}>
                  {activeItem.sport?.replace('_', ' ')}
                </span>
                <h2 className="font-display font-black text-3xl" style={{ margin: 0, marginBottom: '8px', color: 'var(--text-primary)' }}>
                  {activeItem.title}
                </h2>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '15px', lineHeight: '22px' }}>
                  {activeItem.description || 'No description provided.'}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', marginTop: '24px', paddingTop: '16px', fontSize: '12px', color: 'var(--text-muted)' }}>
                  <span>Published on {new Date(activeItem.createdAt).toLocaleDateString(undefined, { dateStyle: 'full' })}</span>
                  <span style={{ fontWeight: 800, color: 'var(--color-primary)' }}>{activeItem.mediaType?.toUpperCase()} HIGHLIGHT</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* UPLOADER / PUBLISH MODAL */}
      <AnimatePresence>
        {showUploadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              background: 'rgba(5, 5, 8, 0.9)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              backdropFilter: 'blur(12px)',
            }}
            onClick={() => setShowUploadModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                width: '100%',
                maxWidth: '600px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: '32px',
                overflow: 'hidden',
                boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
                padding: '32px'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 className="font-display font-black text-3xl text-gradient">Publish Highlight</h2>
                <button
                  onClick={() => setShowUploadModal(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                  className="hover:text-white"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUploadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', letterSpacing: '0.05em' }}>Highlight Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter highlight title (e.g. Finals Point Championship Rally)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: '12px',
                      padding: '14px',
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', letterSpacing: '0.05em' }}>Description</label>
                  <textarea
                    placeholder="Describe the action, athletes involved, and play of the day..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: '12px',
                      padding: '14px',
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                      resize: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', letterSpacing: '0.05em' }}>Sport Category</label>
                  <select
                    value={sport}
                    onChange={(e) => setSport(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: '12px',
                      padding: '14px',
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                    }}
                  >
                    {SPORTS.filter(s => s !== 'all').map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', letterSpacing: '0.05em' }}>Media Upload (Image or Video) *</label>
                  <div
                    style={{
                      border: '2px dashed var(--border-default)',
                      borderRadius: '16px',
                      background: 'var(--bg-surface)',
                      padding: '32px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      position: 'relative'
                    }}
                  >
                    <input
                      type="file"
                      required
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        opacity: 0,
                        cursor: 'pointer',
                      }}
                    />
                    <Plus size={36} style={{ color: 'var(--color-primary)', marginBottom: '12px' }} />
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>Click or Drag & Drop File</p>
                    <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>PNG, JPG, MP4 under 20MB</p>
                  </div>

                  {mediaFile && (
                    <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: 'var(--color-primary-glow)', border: '1px solid var(--border-default)', borderRadius: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-primary)' }}>
                        {mediaType?.toUpperCase()} READ SUCCESS
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Ready for Cloudinary secure upload</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="btn btn-primary w-full py-5 font-black text-lg"
                  style={{ borderRadius: 'var(--radius-xl)', marginTop: '12px' }}
                >
                  {uploading ? 'UPLOADING TO CLOUDINARY...' : 'PUBLISH HIGHLIGHT NOW'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
