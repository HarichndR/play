'use client';
import { useTheme } from '@/contexts/ThemeContext';
import { Moon, Sun } from 'lucide-react';
import { motion } from 'framer-motion';
import styles from './ThemeToggle.module.css';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button 
      className={styles.toggleWrapper} 
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <div className={styles.track}>
        <motion.div 
          className={styles.thumb}
          animate={{ x: theme === 'light' ? 2 : 30 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        >
          {theme === 'light' ? (
            <Sun className={styles.icon} size={16} />
          ) : (
            <Moon className={styles.icon} size={16} />
          )}
        </motion.div>
        <div className={styles.icons}>
          <Sun className={`${styles.bgIcon} ${theme === 'light' ? styles.active : ''}`} size={14} />
          <Moon className={`${styles.bgIcon} ${theme === 'dark' ? styles.active : ''}`} size={14} />
        </div>
      </div>
    </button>
  );
}
