'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Target, Zap, Trophy, Award, AlertCircle } from 'lucide-react';
import styles from '../login/auth.module.css';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    skillLevel: 'Beginner (Just Starting)',
    sports: [] as string[]
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const router = useRouter();

  const sportsList = [
    { id: 'Pickleball', label: 'Pickleball', icon: Target },
    { id: 'Badminton', label: 'Badminton', icon: Zap },
    { id: 'Box Cricket', label: 'Box Cricket', icon: Trophy },
    { id: 'Volleyball', label: 'Volleyball', icon: Award },
  ];

  const handleSportToggle = (sportId: string) => {
    setFormData(prev => ({
      ...prev,
      sports: prev.sports.includes(sportId) 
        ? prev.sports.filter(s => s !== sportId)
        : [...prev.sports, sportId]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Comprehensive frontend validations
    const nameTrimmed = formData.name.trim();
    if (!nameTrimmed) {
      setError('Full Name is required');
      setLoading(false);
      return;
    }
    if (nameTrimmed.length < 3) {
      setError('Full Name must be at least 3 characters long');
      setLoading(false);
      return;
    }

    const emailTrimmed = formData.email.trim();
    if (!emailTrimmed) {
      setError('Email Address is required');
      setLoading(false);
      return;
    }
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(emailTrimmed)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    const phoneDigits = formData.phone.replace(/[\s\-()]/g, '');
    if (!formData.phone.trim()) {
      setError('Phone Number is required');
      setLoading(false);
      return;
    }
    if (phoneDigits.length < 10) {
      setError('Phone Number must contain at least 10 digits');
      setLoading(false);
      return;
    }

    if (!formData.password) {
      setError('Password is required');
      setLoading(false);
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    if (formData.sports.length === 0) {
      setError('Please select at least one sport you love');
      setLoading(false);
      return;
    }

    try {
      // Map skill level display label to backend enum values
      let skillMap = 'beginner';
      if (formData.skillLevel.includes('Intermediate')) skillMap = 'intermediate';
      if (formData.skillLevel.includes('Advanced')) skillMap = 'advanced';
      if (formData.skillLevel.includes('Professional')) skillMap = 'pro';

      // Map sports display label to backend lowercase/snake_case representation
      const sportsMap = formData.sports.map(s => {
        if (s === 'Pickleball') return 'pickleball';
        if (s === 'Badminton') return 'badminton';
        if (s === 'Box Cricket') return 'box_cricket';
        if (s === 'Volleyball') return 'volleyball';
        return s.toLowerCase();
      });

      await register(
        nameTrimmed,
        emailTrimmed,
        formData.password,
        formData.phone.trim(),
        skillMap,
        sportsMap
      );
      
      // Navigate to venues dashboard upon successful registration and auto-login
      router.push('/venues');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.authContainer}>
      <div className={styles.authCard} style={{ maxWidth: '640px' }}>
        <div className={styles.authHeader}>
          <p className={styles.brandTag}>STADIUM PLAYO</p>
          <h1 className={styles.authTitle}>Join the Club</h1>
          <p className={styles.authSubtitle}>Create your athlete profile and start playing today</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.authForm} noValidate>
          {error && (
            <div className={styles.errorMessage}>
              <AlertCircle size={20} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          
          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>Full Name</label>
            <input
              type="text"
              className={styles.inputField}
              placeholder="John Doe"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>Email Address</label>
            <input
              type="email"
              className={styles.inputField}
              placeholder="you@mail.com"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Phone Number</label>
              <input
                type="tel"
                className={styles.inputField}
                placeholder="+91 9876543210"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
              />
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Password</label>
              <input
                type="password"
                className={styles.inputField}
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>Your Skill Level</label>
            <select 
              className={styles.inputField}
              value={formData.skillLevel}
              onChange={(e) => setFormData({...formData, skillLevel: e.target.value})}
            >
              <option>Beginner (Just Starting)</option>
              <option>Intermediate</option>
              <option>Advanced</option>
              <option>Professional</option>
            </select>
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>Sports You Love</label>
            <div className="grid grid-cols-2 gap-3">
              {sportsList.map(sport => {
                const IconComponent = sport.icon;
                const isSelected = formData.sports.includes(sport.id);
                return (
                  <div 
                    key={sport.id} 
                    className={`${styles.sportOption} ${isSelected ? styles.sportOptionActive : ''}`}
                    onClick={() => handleSportToggle(sport.id)}
                  >
                    <IconComponent 
                      size={20} 
                    />
                    <span>{sport.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <button 
            type="submit" 
            className={styles.submitBtn}
            disabled={loading}
          >
            {loading ? 'Registering...' : 'Complete Registration →'}
          </button>
        </form>

        <p className={styles.authFooter}>
          Member already? <Link href="/auth/login" className={styles.footerLink}>Sign In here</Link>
        </p>
      </div>
    </main>
  );
}
