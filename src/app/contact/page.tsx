'use client';
import styles from './contact.module.css';
import { Mail, Phone, MapPin, Send } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="page-layout">
      <div className="container" style={{ paddingTop: '80px', paddingBottom: '120px' }}>
        <header className={styles.header}>
          <h1 className={styles.title}>Get in <span className="text-gradient">Touch</span></h1>
          <p className={styles.subtitle}>Have questions about bookings or events? Our team is here to help you get back on the court.</p>
        </header>

        <div className={styles.contentGrid}>
          <div className={styles.contactInfo}>
            <div className={styles.infoCard}>
              <div className={styles.infoIcon}><Mail size={24} /></div>
              <div>
                <h3 className={styles.infoTitle}>Email Us</h3>
                <p className={styles.infoText}>support@playo.app</p>
              </div>
            </div>
            <div className={styles.infoCard}>
              <div className={styles.infoIcon}><Phone size={24} /></div>
              <div>
                <h3 className={styles.infoTitle}>Call Us</h3>
                <p className={styles.infoText}>+91 98765 43210</p>
              </div>
            </div>
            <div className={styles.infoCard}>
              <div className={styles.infoIcon}><MapPin size={24} /></div>
              <div>
                <h3 className={styles.infoTitle}>Visit Us</h3>
                <p className={styles.infoText}>Koramangala, Bangalore, KA, India</p>
              </div>
            </div>
          </div>

          <form className={styles.contactForm}>
            <div className="input-group">
              <label className="label">Full Name</label>
              <input type="text" className="input" placeholder="John Doe" />
            </div>
            <div className="input-group">
              <label className="label">Email Address</label>
              <input type="email" className="input" placeholder="john@example.com" />
            </div>
            <div className="input-group">
              <label className="label">Message</label>
              <textarea className="textarea" rows={5} placeholder="How can we help?"></textarea>
            </div>
            <button type="submit" className="btn btn-primary w-full py-4 text-lg">
              Send Message <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
