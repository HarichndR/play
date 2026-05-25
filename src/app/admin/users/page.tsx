'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import styles from '../admin.module.css';
import { UserPlus, Search, ChevronLeft, ChevronRight, X, MoreVertical, Edit2, Trash2, Eye, Check, Calendar, CreditCard, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

export default function AdminUsersPage() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 15;

  // Add user modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserSkill, setNewUserSkill] = useState('Beginner');
  const [newUserRole, setNewUserRole] = useState('user');
  const [submittingUser, setSubmittingUser] = useState(false);

  // Actions dropdown
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Detail drawer
  const [detailUser, setDetailUser] = useState<any | null>(null);
  const [detailBookings, setDetailBookings] = useState<any[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Edit modal
  const [editUser, setEditUser] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', skillLevel: '', role: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirm
  const [confirmDelete, setConfirmDelete] = useState<any | null>(null);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace('/');
  }, [loading, user, isAdmin, router]);

  const fetchUsers = useCallback(async () => {
    setTimeout(() => setLoadingData(true), 0);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: LIMIT.toString() });
      if (search) params.append('search', search);
      const { data } = await api.get(`/users?${params}`);
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch { toast.error('Failed to load users'); }
    finally { setTimeout(() => setLoadingData(false), 0); }
  }, [page, search]);

  useEffect(() => {
    if (!isAdmin) return;
    setTimeout(() => { fetchUsers(); }, 0);
  }, [isAdmin, fetchUsers]);

  const openDetail = async (u: any) => {
    setOpenMenuId(null);
    setDetailUser(u);
    setLoadingDetail(true);
    try {
      const { data } = await api.get(`/bookings?search=${u.email}&limit=20`);
      setDetailBookings(data.bookings || []);
    } catch { setDetailBookings([]); }
    finally { setLoadingDetail(false); }
  };

  const openEdit = (u: any) => {
    setOpenMenuId(null);
    setEditUser(u);
    setEditForm({ name: u.name || '', email: u.email || '', phone: u.phone || '', skillLevel: u.skillLevel || 'Beginner', role: u.role || 'user' });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setSavingEdit(true);
    try {
      await api.put(`/users/${editUser._id}`, editForm);
      toast.success('Athlete updated');
      setEditUser(null);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally { setSavingEdit(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/users/${id}`);
      toast.success('Athlete removed');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    } finally { setConfirmDelete(null); }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail || !newUserPassword) { toast.error('Name, email, and password are required'); return; }
    setSubmittingUser(true);
    try {
      await api.post('/users', { name: newUserName, email: newUserEmail, phone: newUserPhone, password: newUserPassword, skillLevel: newUserSkill, role: newUserRole });
      toast.success('Athlete registered successfully!');
      setShowAddModal(false);
      setNewUserName(''); setNewUserEmail(''); setNewUserPhone(''); setNewUserPassword('');
      setNewUserSkill('Beginner'); setNewUserRole('user');
      fetchUsers();
    } catch (err: any) { toast.error(err.response?.data?.message || 'Failed to register athlete'); }
    finally { setSubmittingUser(false); }
  };

  const getSkillBadgeClass = (level: string) => {
    if (level === 'Advanced') return styles.badgePrimary;
    if (level === 'Intermediate') return styles.badgePending;
    return styles.badgeNeutral;
  };

  const totalPages = Math.ceil(total / LIMIT);

  if (loading || loadingData) {
    return (
      <div style={{ padding: '32px' }}>
        <div className={styles.section}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={styles.skeleton} style={{ height: '64px', margin: '16px', borderRadius: '8px' }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 32px 120px' }} onClick={() => openMenuId && setOpenMenuId(null)}>
      <div className={styles.pageHeaderRow} style={{ marginBottom: '32px' }}>
        <div>
          <h1 className={styles.pageTitle}>Athlete Directory</h1>
          <p className={styles.pageSubtitle}>Manage registered athletes, assign roles, and view community statistics.</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className={styles.btnPrimary} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <UserPlus size={16} /> Add User
        </button>
      </div>

      <div className={styles.section}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #c2c6d8', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', background: '#f9f9ff' }}>
          <div className={styles.searchContainer} style={{ marginBottom: 0, flex: '1 1 280px', maxWidth: '420px' }}>
            <span className={styles.searchIcon} style={{ display: 'flex', alignItems: 'center' }}><Search size={18} className="text-secondary" /></span>
            <input type="text" placeholder="Search by name, email, or sport..." className={styles.searchInput} value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Athlete</th><th>Email</th><th>Skill Level</th><th>Sports</th><th>Role</th><th>Joined Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length > 0 ? users.map((u) => (
                <tr key={u._id} className={styles.tableRow}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div className={styles.avatarCircle}>{u.name?.charAt(0) || '?'}</div>
                      <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ fontFamily: 'Inter, sans-serif', color: 'var(--text-secondary)', fontSize: '14px' }}>{u.email}</td>
                  <td><span className={`${styles.badge} ${getSkillBadgeClass(u.skillLevel || 'Beginner')}`}>{u.skillLevel || 'Beginner'}</span></td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>{(u.sports || []).slice(0, 2).join(', ') || '—'}</td>
                  <td><span className={`${styles.badge} ${u.role === 'admin' ? styles.badgeAdmin : styles.badgeNeutral}`}>{u.role || 'user'}</span></td>
                  <td style={{ fontFamily: 'Inter, sans-serif', color: 'var(--text-secondary)', fontSize: '14px' }}>
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ position: 'relative', display: 'inline-block' }} onClick={e => e.stopPropagation()}>
                      <button
                        className={styles.actionBtn}
                        title="More options"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' }}
                        onClick={() => setOpenMenuId(openMenuId === u._id ? null : u._id)}
                      >
                        <MoreVertical size={16} />
                      </button>
                      <AnimatePresence>
                        {openMenuId === u._id && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: -4 }}
                            style={{ position: 'absolute', right: 0, top: '36px', background: 'var(--bg-card, #fff)', border: '1px solid var(--border-default, #e2e8f0)', borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 50, minWidth: '160px', overflow: 'hidden' }}
                          >
                            {[
                              { icon: <Eye size={14} />, label: 'View Details', action: () => openDetail(u), color: 'var(--text-primary)' },
                              { icon: <Edit2 size={14} />, label: 'Edit Athlete', action: () => openEdit(u), color: 'var(--text-primary)' },
                              { icon: <Trash2 size={14} />, label: 'Delete', action: () => { setOpenMenuId(null); setConfirmDelete(u); }, color: '#dc2626' },
                            ].map(item => (
                              <button key={item.label} onClick={item.action}
                                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 16px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: item.color, fontFamily: 'Inter, sans-serif', textAlign: 'left' }}
                              >
                                {item.icon}{item.label}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '64px', color: 'var(--text-secondary)', fontFamily: 'Inter, sans-serif' }}>No athletes matching your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.pagination}>
          <span className={styles.paginationInfo}>Showing {Math.min((page - 1) * LIMIT + 1, total)}–{Math.min(page * LIMIT, total)} of {total} entries</span>
          <div className={styles.paginationBtns}>
            <button className={styles.paginationBtn} disabled={page === 1} onClick={() => setPage(p => p - 1)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronLeft size={16} /></button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(pg => (
              <button key={pg} className={`${styles.paginationBtn} ${pg === page ? styles.paginationBtnActive : ''}`} onClick={() => setPage(pg)}>{pg}</button>
            ))}
            <button className={styles.paginationBtn} disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronRight size={16} /></button>
          </div>
        </div>
      </div>

      {/* ── Athlete Detail Drawer ── */}
      <AnimatePresence>
        {detailUser && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 300, display: 'flex' }} onClick={() => setDetailUser(null)}>
            <div style={{ flex: 1, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} />
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              style={{ width: '100%', maxWidth: '480px', background: 'var(--bg-card, #fff)', height: '100%', overflowY: 'auto', boxShadow: '-8px 0 32px rgba(0,0,0,0.15)' }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'var(--bg-card, #fff)', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div className={styles.avatarCircle} style={{ width: '48px', height: '48px', fontSize: '1.2rem' }}>{detailUser.name?.charAt(0)}</div>
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{detailUser.name}</h2>
                    <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>{detailUser.email}</p>
                  </div>
                </div>
                <button onClick={() => setDetailUser(null)} style={{ background: 'var(--bg-surface)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={16} />
                </button>
              </div>

              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Profile Info */}
                <div style={{ background: 'var(--bg-surface)', borderRadius: '12px', padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {[
                    ['Phone', detailUser.phone || '—'],
                    ['Role', detailUser.role || 'user'],
                    ['Skill', detailUser.skillLevel || 'Beginner'],
                    ['Sports', (detailUser.sports || []).join(', ') || '—'],
                    ['Matches', detailUser.stats?.matchesPlayed ?? '—'],
                    ['Rating', detailUser.stats?.rating ?? '—'],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 2px' }}>{label}</p>
                      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{val}</p>
                    </div>
                  ))}
                </div>

                {/* Booking History */}
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>Booking History</h3>
                  {loadingDetail ? (
                    Array.from({ length: 3 }).map((_, i) => <div key={i} className={styles.skeleton} style={{ height: '56px', borderRadius: '8px', marginBottom: '8px' }} />)
                  ) : detailBookings.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>No bookings found.</p>
                  ) : detailBookings.map(b => (
                    <div key={b._id} style={{ background: 'var(--bg-surface)', borderRadius: '10px', padding: '12px 14px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{b.venue?.name || '—'}</p>
                        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                          {b.date ? new Date(b.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''} · {b.startTime}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>₹{b.totalAmount?.toLocaleString('en-IN')}</p>
                        <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: b.status === 'confirmed' ? 'rgba(21,128,61,0.1)' : 'rgba(234,179,8,0.1)', color: b.status === 'confirmed' ? '#16a34a' : 'var(--warning, #d97706)' }}>
                          {b.status?.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Edit Athlete Modal ── */}
      <AnimatePresence>
        {editUser && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }} onClick={() => setEditUser(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 16 }}
              style={{ background: 'var(--bg-card, #fff)', borderRadius: '20px', width: '100%', maxWidth: '480px', overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.2)' }}
              onClick={e => e.stopPropagation()}>
              <div style={{ padding: '24px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Edit Athlete</h2>
                <button onClick={() => setEditUser(null)} style={{ background: 'var(--bg-main)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveEdit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className={styles.formGroup}><label className={styles.formLabel}>Full Name</label><input type="text" required className={styles.formInput} value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
                <div className={styles.formGroup}><label className={styles.formLabel}>Email</label><input type="email" required className={styles.formInput} value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
                <div className={styles.formGroup}><label className={styles.formLabel}>Phone</label><input type="tel" className={styles.formInput} value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Skill Level</label>
                    <select className={styles.formSelect} value={editForm.skillLevel} onChange={e => setEditForm({ ...editForm, skillLevel: e.target.value })}>
                      <option value="Beginner">Beginner</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Role</label>
                    <select className={styles.formSelect} value={editForm.role} onChange={e => setEditForm({ ...editForm, role: e.target.value })}>
                      <option value="user">User / Athlete</option><option value="admin">Administrator</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setEditUser(null)} className={styles.btnGhost}>Cancel</button>
                  <button type="submit" className={styles.btnPrimary} disabled={savingEdit} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Check size={16} /> {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Add Athlete Modal ── */}
      <AnimatePresence>
        {showAddModal && (
          <div className={styles.modalOverlay} onClick={() => setShowAddModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={styles.modalContent} style={{ maxWidth: '500px', width: '100%', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <h3 className={styles.modalTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <UserPlus size={20} style={{ color: 'var(--am-primary)' }} /> Register Athlete
                </h3>
                <button className={styles.modalCloseBtn} onClick={() => setShowAddModal(false)}><X size={20} /></button>
              </div>
              <form onSubmit={handleCreateUser} className={styles.modalForm}>
                <div className={styles.formGroup}><label className={styles.formLabel}>Full Name</label><input type="text" required className={styles.formInput} placeholder="e.g. Harish Chandra" value={newUserName} onChange={e => setNewUserName(e.target.value)} /></div>
                <div className={styles.formGroup} style={{ marginTop: '16px' }}><label className={styles.formLabel}>Email Address</label><input type="email" required className={styles.formInput} placeholder="name@example.com" value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} /></div>
                <div className={styles.formGroup} style={{ marginTop: '16px' }}><label className={styles.formLabel}>Phone Number</label><input type="tel" className={styles.formInput} placeholder="+91 9876543210" value={newUserPhone} onChange={e => setNewUserPhone(e.target.value)} /></div>
                <div className={styles.formGroup} style={{ marginTop: '16px' }}><label className={styles.formLabel}>Password</label><input type="password" required className={styles.formInput} placeholder="••••••••" value={newUserPassword} onChange={e => setNewUserPassword(e.target.value)} /></div>
                <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Skill Level</label>
                    <select className={styles.formSelect} value={newUserSkill} onChange={e => setNewUserSkill(e.target.value)}>
                      <option value="Beginner">Beginner</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div className={styles.formGroup} style={{ flex: 1 }}>
                    <label className={styles.formLabel}>Access Role</label>
                    <select className={styles.formSelect} value={newUserRole} onChange={e => setNewUserRole(e.target.value)}>
                      <option value="user">User / Athlete</option><option value="admin">Administrator</option>
                    </select>
                  </div>
                </div>
                <div className={styles.modalActions} style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" className={styles.btnOutline} onClick={() => setShowAddModal(false)}>Cancel</button>
                  <button type="submit" className={styles.btnPrimary} disabled={submittingUser}>{submittingUser ? 'Registering...' : 'Confirm Registration'}</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        title="Delete Athlete"
        message={`Permanently delete "${confirmDelete?.name}"? All their bookings and data will be lost.`}
        confirmLabel="Delete Athlete"
        danger
        onConfirm={() => confirmDelete && handleDelete(confirmDelete._id)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
