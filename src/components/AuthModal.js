import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, ShieldAlert, Key } from 'lucide-react';
import styles from './AuthModal.module.css';

export default function AuthModal({ onClose, onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('login'); // 'login' or 'register'
  
  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Register fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to log in');

      onLoginSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          adminPasscode: showAdminPass ? adminPasscode : '',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to sign up');

      onLoginSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>
            {activeTab === 'login' ? 'Access Board' : 'Create Account'}
          </h2>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Tab Selection */}
        <div className={styles.tabContainer}>
          <button
            type="button"
            className={`${styles.tab} ${activeTab === 'login' ? styles.tabActive : ''}`}
            onClick={() => {
              setActiveTab('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`${styles.tab} ${activeTab === 'register' ? styles.tabActive : ''}`}
            onClick={() => {
              setActiveTab('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className={styles.errorBanner}>
            <ShieldAlert size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Forms */}
        {activeTab === 'login' ? (
          <form onSubmit={handleLoginSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <Mail size={12} /> Email Address
              </label>
              <input
                type="email"
                className={styles.input}
                placeholder="e.g. yourname@college.edu"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <Lock size={12} /> Password
              </label>
              <input
                type="password"
                className={styles.input}
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className={`btn btn-primary ${styles.submitBtn}`} disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <UserIcon size={12} /> Full Name
              </label>
              <input
                type="text"
                className={styles.input}
                placeholder="e.g. John Doe"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <Mail size={12} /> Email Address
              </label>
              <input
                type="email"
                className={styles.input}
                placeholder="e.g. johndoe@college.edu"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <Lock size={12} /> Password (Min. 6 chars)
              </label>
              <input
                type="password"
                className={styles.input}
                placeholder="••••••••"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            {/* Optional Admin Passcode Switch */}
            <div className={styles.checkboxContainer}>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={showAdminPass}
                  onChange={(e) => setShowAdminPass(e.target.checked)}
                />
                <span>Register as Bulletin Poster</span>
              </label>
            </div>

            {showAdminPass && (
              <div className={styles.formGroup} style={{ marginTop: '0.5rem' }}>
                <label className={styles.label} style={{ color: 'var(--accent)' }}>
                  <Key size={12} /> Admin Passcode
                </label>
                <input
                  type="password"
                  className={styles.input}
                  placeholder="e.g. admin123"
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  required={showAdminPass}
                />
                <span className={styles.hintText}>
                  Enter admin passcode to get posting privileges (Default is `admin123`).
                </span>
              </div>
            )}

            <button type="submit" className={`btn btn-primary ${styles.submitBtn}`} disabled={loading}>
              {loading ? 'Creating Account...' : 'Register'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
