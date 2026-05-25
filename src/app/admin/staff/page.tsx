'use client';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '../admin.module.css';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { STAFF_PERMISSIONS } from '@/lib/constants';
import { 
  X, 
  Shield, 
  Search, 
  UserPlus, 
  Edit2, 
  Trash2, 
  Check, 
  User, 
  ShieldCheck, 
  ShieldAlert,
  Key
} from 'lucide-react';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface StaffMember {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  permissions: string[];
  isActive: boolean;
}

export default function AdminStaffPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const router = useRouter();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [staffSearch, setStaffSearch] = useState('');
  
  // Creation / editing state
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [confirmDeleteStaff, setConfirmDeleteStaff] = useState<StaffMember | null>(null);

  // Advanced Staff creation options
  const [createAccount, setCreateAccount] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [staffRes, usersRes] = await Promise.all([
        api.get('/staff'),
        api.get('/users?limit=200'),
      ]);
      setStaff(staffRes.data.staff || []);
      setAllUsers(usersRes.data.users || []);
    } catch {
      toast.error('Failed to load staff metadata');
    } finally {
      setTimeout(() => setLoading(false), 0);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.replace('/');
      return;
    }
    const t = setTimeout(() => {
      fetchData();
    }, 0);
    return () => clearTimeout(t);
  }, [authLoading, isAdmin, router, fetchData]);

  const handleOpenAdd = () => {
    setEditingStaff(null);
    setSelectedUser('');
    setSelectedPermissions([]);
    setIsActive(true);
    setCreateAccount(false);
    setNewStaffName('');
    setNewStaffEmail('');
    setNewStaffPhone('');
    setNewStaffPassword('');
    setShowModal(true);
  };

  const handleOpenEdit = (member: StaffMember) => {
    setEditingStaff(member);
    setSelectedUser(member.user._id);
    setSelectedPermissions(member.permissions);
    setIsActive(member.isActive);
    setCreateAccount(false);
    setShowModal(true);
  };

  const handleResetPassword = async (member: StaffMember) => {
    const newPass = prompt(`Enter new password for ${member.user.name} (minimum 6 characters):`);
    if (newPass === null) return;
    if (newPass.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }
    try {
      await api.post(`/staff/${member._id}/reset-password`, { newPassword: newPass });
      toast.success('Staff password restored successfully!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to restore password');
    }
  };

  const handlePermissionToggle = (key: string) => {
    setSelectedPermissions(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createAccount && !selectedUser) {
      toast.error('Please select a user');
      return;
    }
    if (createAccount && (!newStaffName || !newStaffEmail || !newStaffPassword)) {
      toast.error('Name, email, and password are required for new accounts');
      return;
    }

    try {
      await api.post('/staff', {
        userId: createAccount ? undefined : selectedUser,
        createAccount,
        name: newStaffName,
        email: newStaffEmail,
        phone: newStaffPhone,
        password: newStaffPassword,
        permissions: selectedPermissions,
        isActive,
      });
      toast.success(editingStaff ? 'Staff privileges updated' : 'Staff added successfully');
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update staff permissions');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/staff/${id}`);
      toast.success('Staff access revoked');
      fetchData();
    } catch {
      toast.error('Failed to revoke staff access');
    } finally { setConfirmDeleteStaff(null); }
  };

  const filteredStaff = staff.filter(s =>
    s.user?.name?.toLowerCase().includes(staffSearch.toLowerCase()) ||
    s.user?.email?.toLowerCase().includes(staffSearch.toLowerCase())
  );

  // Filter out users who are already staff members or super-admins (they already have all permissions)
  const availableUsers = allUsers.filter(u => 
    u.role !== 'admin' && 
    !staff.some(s => s.user?._id === u._id)
  );

  if (authLoading || loading) {
    return (
      <div style={{ padding: '32px' }}>
        <div className={styles.skeleton} style={{ height: '80px', marginBottom: '24px', borderRadius: '16px' }} />
        <div className={styles.skeleton} style={{ height: '400px', borderRadius: '24px' }} />
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 32px 120px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 className={styles.pageTitle}>Staff Permissions Matrix</h1>
          <p className={styles.pageSubtitle}>Manage staff accounts, assign granular role access capabilities, and monitor access levels.</p>
        </div>
        <button className={styles.btnPrimary} onClick={handleOpenAdd} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <UserPlus size={18} />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Staff Listing Grid */}
      <div className={styles.section} style={{ overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-surface)' }}>
          <h2 className={styles.sectionTitle} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Shield size={20} className="text-primary" /> Active Authorized Staff
          </h2>
          <div className={styles.searchContainer} style={{ marginBottom: 0, width: '280px' }}>
            <span className={styles.searchIcon} style={{ display: 'flex', alignItems: 'center' }}><Search size={16} /></span>
            <input
              type="text"
              placeholder="Search staff email or name..."
              className={styles.searchInput}
              value={staffSearch}
              onChange={(e) => setStaffSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontFamily: 'Inter, sans-serif' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-default)', background: 'var(--bg-main)', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
                <th style={{ padding: '16px 24px' }}>Staff Name</th>
                <th style={{ padding: '16px 24px' }}>Contact Email</th>
                <th style={{ padding: '16px 24px' }}>Status</th>
                <th style={{ padding: '16px 24px' }}>Assigned Permissions</th>
                <th style={{ padding: '16px 24px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No staff members found on the system. Click &quot;Add Staff Member&quot; to delegate permissions.
                  </td>
                </tr>
              ) : filteredStaff.map((member) => (
                <tr key={member._id} style={{ borderBottom: '1px solid var(--border-default)', transition: 'background-color 0.2s' }} className="hover:bg-bg-surface/50">
                  <td style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div className={styles.avatarPlaceholder} style={{ width: '36px', height: '36px', fontSize: '0.9rem' }}>
                        {member.user?.name?.charAt(0) || 'U'}
                      </div>
                      <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{member.user?.name || 'Athlete'}</span>
                    </div>
                  </td>
                  <td style={{ padding: '20px 24px', color: 'var(--text-secondary)' }}>{member.user?.email}</td>
                  <td style={{ padding: '20px 24px' }}>
                    <span style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '4px',
                      padding: '4px 10px', 
                      borderRadius: 'var(--radius-full)', 
                      fontSize: '11px', 
                      fontWeight: 800,
                      background: member.isActive ? 'rgba(21, 128, 61, 0.1)' : 'rgba(220, 38, 38, 0.1)',
                      color: member.isActive ? 'var(--color-accent)' : 'var(--color-danger)'
                    }}>
                      {member.isActive ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
                      {member.isActive ? 'ACTIVE' : 'SUSPENDED'}
                    </span>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {member.permissions.length === 0 ? (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>No permission grants</span>
                      ) : member.permissions.map(p => {
                        const permLabel = STAFF_PERMISSIONS.find(sp => sp.key === p)?.label || p;
                        return (
                          <span key={p} style={{ 
                            fontSize: '11px', 
                            fontWeight: 600, 
                            padding: '3px 8px', 
                            borderRadius: 'var(--radius-sm)', 
                            background: 'var(--bg-main)', 
                            border: '1px solid var(--border-default)',
                            color: 'var(--text-primary)'
                          }}>
                            {permLabel}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                      <button 
                        className={styles.actionBtn} 
                        title="Restore Password" 
                        onClick={() => handleResetPassword(member)}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Key size={14} />
                      </button>
                      <button 
                        className={styles.actionBtn} 
                        title="Edit Permissions" 
                        onClick={() => handleOpenEdit(member)}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        className={`${styles.actionBtn} ${styles.actionBtnDanger}`} 
                        title="Revoke All Access" 
                        onClick={() => setConfirmDeleteStaff(member)}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grant Access Modal */}
      <AnimatePresence>
        {showModal && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'rgba(0,0,0,0.5)' }} onClick={() => setShowModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              style={{ background: 'var(--bg-card)', borderRadius: '20px', width: '100%', maxWidth: '580px', overflow: 'hidden', boxShadow: 'var(--shadow-xl)', border: '1px solid var(--border-default)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 900, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Shield size={22} className="text-primary" /> {editingStaff ? 'Modify Staff Grants' : 'Delegate Staff Access'}
                </h2>
                <button onClick={() => setShowModal(false)} className={styles.actionBtn}><X size={20} /></button>
              </div>
              <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
                
                {/* Mode Toggle */}
                {!editingStaff && (
                  <div className={styles.formGroup} style={{ marginBottom: '16px' }}>
                    <label className={styles.formLabel}>Registration Type</label>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button
                        type="button"
                        onClick={() => setCreateAccount(false)}
                        className={`btn ${!createAccount ? 'btn-primary' : 'btn-ghost'} py-2 px-4`}
                        style={{ flex: 1, borderRadius: 'var(--radius-md)', fontWeight: 700, fontSize: '13px' }}
                      >
                        Link Existing Athlete
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreateAccount(true)}
                        className={`btn ${createAccount ? 'btn-primary' : 'btn-ghost'} py-2 px-4`}
                        style={{ flex: 1, borderRadius: 'var(--radius-md)', fontWeight: 700, fontSize: '13px' }}
                      >
                        Create New Account
                      </button>
                    </div>
                  </div>
                )}

                {/* Account Form Fields */}
                {createAccount && !editingStaff ? (
                  <>
                    <div className={styles.formGroup}>
                      <label className={styles.formLabel}>Full Name</label>
                      <input
                        type="text"
                        required
                        className={styles.formInput}
                        placeholder="e.g. Vikram Malhotra"
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                      />
                    </div>
                    <div className={styles.formGroup} style={{ marginTop: '16px' }}>
                      <label className={styles.formLabel}>Email Address</label>
                      <input
                        type="email"
                        required
                        className={styles.formInput}
                        placeholder="email@example.com"
                        value={newStaffEmail}
                        onChange={(e) => setNewStaffEmail(e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                      <div className={styles.formGroup} style={{ flex: 1 }}>
                        <label className={styles.formLabel}>Phone Number</label>
                        <input
                          type="tel"
                          className={styles.formInput}
                          placeholder="+91..."
                          value={newStaffPhone}
                          onChange={(e) => setNewStaffPhone(e.target.value)}
                        />
                      </div>
                      <div className={styles.formGroup} style={{ flex: 1 }}>
                        <label className={styles.formLabel}>Password</label>
                        <input
                          type="password"
                          required
                          className={styles.formInput}
                          placeholder="••••••••"
                          value={newStaffPassword}
                          onChange={(e) => setNewStaffPassword(e.target.value)}
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  /* User Selector */
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Select Athlete</label>
                    {editingStaff ? (
                      <div style={{ padding: '12px 16px', background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <User size={16} />
                        <span>{editingStaff.user.name} ({editingStaff.user.email})</span>
                      </div>
                    ) : (
                      <select 
                        className={styles.formSelect} 
                        value={selectedUser} 
                        onChange={(e) => setSelectedUser(e.target.value)}
                        required
                      >
                        <option value="">-- Choose Athlete --</option>
                        {availableUsers.map(u => (
                          <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Status Toggle */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Account Status</label>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                      type="button" 
                      onClick={() => setIsActive(true)}
                      className={`btn ${isActive ? 'btn-primary' : 'btn-ghost'} py-3 px-6`}
                      style={{ flex: 1, borderRadius: 'var(--radius-md)', fontWeight: 700 }}
                    >
                      Active
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setIsActive(false)}
                      className={`btn ${!isActive ? 'btn-danger text-white' : 'btn-ghost'} py-3 px-6`}
                      style={{ flex: 1, borderRadius: 'var(--radius-md)', fontWeight: 700 }}
                    >
                      Suspended
                    </button>
                  </div>
                </div>

                {/* Permission Matrix Checkboxes */}
                <div className={styles.formGroup}>
                  <label className={styles.formLabel} style={{ marginBottom: '12px' }}>Grants & Authorities</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', padding: '16px', background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)' }}>
                    {STAFF_PERMISSIONS.map(p => {
                      const isChecked = selectedPermissions.includes(p.key);
                      return (
                        <label 
                          key={p.key} 
                          style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '10px', 
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: 600,
                            color: isChecked ? 'var(--text-primary)' : 'var(--text-secondary)',
                            padding: '6px'
                          }}
                        >
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => handlePermissionToggle(p.key)}
                            style={{ 
                              width: '16px', 
                              height: '16px', 
                              cursor: 'pointer',
                              accentColor: 'var(--color-primary)'
                            }}
                          />
                          <span>{p.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '12px', marginTop: '32px' }}>
                  <button type="button" onClick={() => setShowModal(false)} className={styles.btnGhost} style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
                  <button type="submit" className={styles.btnPrimary} style={{ flex: 1, justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Check size={16} /> 
                    <span>{editingStaff ? 'Update Matrix' : 'Grant Privileges'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!confirmDeleteStaff}
        title="Revoke Staff Access"
        message={`Remove all staff privileges from "${confirmDeleteStaff?.user?.name}"? They will lose all administrative access immediately.`}
        confirmLabel="Revoke Access"
        danger
        onConfirm={() => confirmDeleteStaff && handleDelete(confirmDeleteStaff._id)}
        onCancel={() => setConfirmDeleteStaff(null)}
      />
    </div>
  );
}
