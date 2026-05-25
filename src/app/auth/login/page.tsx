'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import styles from './auth.module.css';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const loggedInUser = await login(email, password);
      if (loggedInUser?.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/venues');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.authContainer}>
        <div className={styles.authCard}>
          <div className={styles.authHeader}>
            <p className={styles.brandTag}>STADIUM PLAYO</p>
            <h1 className={styles.authTitle}>Hello Again</h1>
            <p className={styles.authSubtitle}>Enter your credentials to access your sports hub</p>
          </div>

          <form onSubmit={handleSubmit} className={styles.authForm}>
            {error && <div className="error-message mb-4">{error}</div>}
            
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Email Address</label>
              <input
                type="email"
                className={styles.inputField}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Security Password</label>
              <input
                type="password"
                className={styles.inputField}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button 
              type="submit" 
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading ? 'Signing In...' : 'Sign In To Account'}
            </button>
          </form>

          <p className={styles.authFooter}>
            New to Playo? <Link href="/auth/register" className={styles.footerLink}>Create an account</Link>
          </p>

          <div className={styles.authLogos}>
             {/* Decorative icons as seen in prototype */}
             <div className={styles.miniIcon}>🎾</div>
             <div className={styles.miniIcon}>🏸</div>
             <div className={styles.miniIcon}>🏏</div>
             <div className={styles.miniIcon}>🏐</div>
          </div>
        </div>
      </main>
  );
}
