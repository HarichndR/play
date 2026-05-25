'use client';
import React, { useEffect, useState } from 'react';
import styles from './DynamicBackground.module.css';

export default function DynamicBackground() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTimeout(() => setMounted(true), 0);
  }, []);

  if (!mounted) return null;

  return (
    <div className={styles.backgroundContainer}>
      <div className={styles.glowOrb} style={{ top: '10%', left: '20%', background: 'var(--color-primary-glow)' }} />
      <div className={styles.glowOrb} style={{ top: '60%', right: '10%', background: 'rgba(87, 197, 182, 0.2)' }} />
      <div className={styles.glowOrb} style={{ bottom: '-10%', left: '50%', background: 'rgba(147, 51, 234, 0.15)' }} />
      
      <div className={styles.courtLines}>
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <g stroke="rgba(0, 0, 0, 0.03)" strokeWidth="2" fill="none">
            {/* Abstract court lines */}
            <rect x="5%" y="10%" width="90%" height="80%" rx="20" />
            <line x1="50%" y1="10%" x2="50%" y2="90%" strokeDasharray="10 10" />
            <circle cx="50%" cy="50%" r="150" />
            <circle cx="5%" cy="50%" r="80" />
            <circle cx="95%" cy="50%" r="80" />
            
            {/* Pickleball specific inner lines */}
            <rect x="5%" y="25%" width="15%" height="50%" />
            <rect x="80%" y="25%" width="15%" height="50%" />
          </g>
        </svg>
      </div>
      
      <div className={styles.noiseOverlay} />
    </div>
  );
}
