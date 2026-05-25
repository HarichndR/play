'use client';
import styles from './about.module.css';
import { motion } from 'framer-motion';
import { Shield, Users, Target, Zap } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="page-layout">
      <div className="container" style={{ paddingTop: '80px', paddingBottom: '120px' }}>
        <header className={styles.header}>
          <h1 className={styles.title}>Our <span className="text-gradient">Mission</span></h1>
          <p className={styles.subtitle}>Playo is on a journey to build the world's most vibrant and connected sports community.</p>
        </header>

        <section className={styles.grid}>
          <div className={styles.card}>
            <div className={styles.iconWrapper}><Users size={32} /></div>
            <h3 className={styles.cardTitle}>Community First</h3>
            <p className={styles.cardText}>We believe sports are better together. Our platform is built to help you find teammates and rivals who share your passion.</p>
          </div>
          <div className={styles.card}>
            <div className={styles.iconWrapper}><Shield size={32} /></div>
            <h3 className={styles.cardTitle}>Trusted Venues</h3>
            <p className={styles.cardText}>We partner only with the highest-quality facilities to ensure every match you play is on a professional-grade surface.</p>
          </div>
          <div className={styles.card}>
            <div className={styles.iconWrapper}><Target size={32} /></div>
            <h3 className={styles.cardTitle}>Performance Driven</h3>
            <p className={styles.cardText}>Track your progress, earn ratings, and climb the global leaderboards as you elevate your game.</p>
          </div>
          <div className={styles.card}>
            <div className={styles.iconWrapper}><Zap size={32} /></div>
            <h3 className={styles.cardTitle}>Instant Access</h3>
            <p className={styles.cardText}>Booking a court shouldn't be a chore. With Playo, you're always just two clicks away from your next game.</p>
          </div>
        </section>

        <section className={styles.footer}>
          <h2 className={styles.footerTitle}>Ready to join the elite?</h2>
          <button className="btn btn-primary px-10 py-5" onClick={() => window.location.href='/auth/register'}>Create Your Profile</button>
        </section>
      </div>
    </div>
  );
}
