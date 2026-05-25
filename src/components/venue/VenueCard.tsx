'use client';
import Link from 'next/link';
import { MapPin, Star, ChevronRight } from 'lucide-react';
import { getMinCourtPrice } from '@/lib/venueUtils';
import styles from './VenueCard.module.css';

interface VenueCardProps {
  venue: {
    _id: string;
    name: string;
    location: {
      address: string;
      city: string;
    } | string;
    sports: string[];
    rating: number;
    images: string[];
    courts?: { name?: string; pricePerHour?: number; sport?: string }[];
    pricePerHour?: number;
    price?: number;
  };
}

export default function VenueCard({ venue }: VenueCardProps) {
  const cityDisplay = typeof venue.location === 'object' && venue.location?.city 
    ? (typeof venue.location.city === 'object' ? (venue.location.city as any).name : venue.location.city)
    : '';

  const displayLocation = typeof venue.location === 'string' 
    ? venue.location 
    : `${venue.location?.address || ''}${cityDisplay ? ', ' + cityDisplay : ''}`;

  const displaySport = Array.isArray(venue.sports) 
    ? venue.sports[0]?.replace('_', ' ') 
    : (venue as any).sport?.replace('_', ' ') || 'Sport';

  const minPrice = getMinCourtPrice(venue);
  const displayPrice = minPrice ?? venue.pricePerHour ?? venue.price ?? '—';
  const firstCourt = venue.courts?.[0];

  return (
    <div className={styles.card}>
      <Link href={`/venues/${venue._id}`} className={styles.imageWrapper}>
        <img 
          src={venue.images?.[0] || '/venue-placeholder.jpg'} 
          alt={venue.name} 
          className={styles.image}
        />
        <div className={styles.badges}>
          <span className={styles.sportBadge}>
            {displaySport.toUpperCase()}
          </span>
        </div>
      </Link>
      
      <div className={styles.content}>
        {firstCourt?.name && (
          <p className={styles.courtName}>{firstCourt.name}</p>
        )}
        <div className={styles.header}>
          <h3 className={styles.name}>{venue.name}</h3>
          <div className={styles.rating}>
            <Star size={14} fill="#FFB800" stroke="none" />
            <span>{venue.rating?.toFixed(1) || '4.5'}</span>
          </div>
        </div>
        
        <div className={styles.location}>
          <MapPin size={14} />
          <span>{displayLocation}</span>
        </div>
        
        <div className={styles.footer}>
          <div className={styles.priceInfo}>
            <p className={styles.priceLabel}>Starting from</p>
            <p className={styles.price}>₹{displayPrice}<small>/hr</small></p>
          </div>
          
          <Link href={`/venues/${venue._id}`} className={styles.cta}>
            <ChevronRight size={24} />
          </Link>
        </div>
      </div>
    </div>
  );
}
