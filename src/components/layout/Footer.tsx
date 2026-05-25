import React from 'react';
import Link from 'next/link';
import styles from './Footer.module.css';

const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.brand}>
            <Link href="/" className={styles.logo}>
              Playo
            </Link>
            <p className={styles.description}>
              © 2024 Playo. All rights reserved. Your game, your court.
            </p>
          </div>

          <div className={styles.links}>
            <h4 className={styles.heading}>Play</h4>
            <Link href="/venues">Explore Venues</Link>
            <Link href="/events">Join Games</Link>
            <Link href="/leaderboard">Leaderboard</Link>
          </div>

          <div className={styles.links}>
            <h4 className={styles.heading}>Account</h4>
            <Link href="/profile">Profile</Link>
            <Link href="/bookings">My Bookings</Link>
            <Link href="/notifications">Notifications</Link>
          </div>

          <div className={styles.links}>
            <h4 className={styles.heading}>Company</h4>
            <Link href="/about">About Us</Link>
            <Link href="/contact">Contact Us</Link>
            <Link href="/privacy">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
