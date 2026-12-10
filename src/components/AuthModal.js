import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X, Mail, Lock, User as UserIcon, ShieldAlert, Key } from 'lucide-react';
import styles from './AuthModal.module.css';

export default function AuthModal({ onClose, onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('login'); // 'login' or 'register'

  // Sliding active tab indicator (zero drift on mount via useLayoutEffect)
  const tabContainerRef = useRef(null);
  const loginTabRef = useRef(null);
  const registerTabRef = useRef(null);
  const [slider, setSlider] = useState({ left: 0, width: 0, ready: false });
  const [animateSlider, setAnimateSlider] = useState(false);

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

  useLayoutEffect(() => {
    const activeBtn = activeTab === 'login' ? loginTabRef.current : registerTabRef.current;
    if (activeBtn) {
      setSlider({
        left: Math.round(activeBtn.offsetLeft),
        width: Math.round(activeBtn.offsetWidth),
        ready: true,
      });
    }
    const raf = requestAnimationFrame(() => setAnimateSlider(true));
    return () => cancelAnimationFrame(raf);
  }, [activeTab]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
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
    if (loading) return;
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
    <div
      className={styles.overlay}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
        {/* Header */}
        <div className={styles.header}>
          <h2 id="auth-modal-title" className={styles.title}>
            {activeTab === 'login' ? 'Access Board' : 'Create Account'}
          </h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close sign in dialog">
            <X size={20} />
          </button>
        </div>

        {/* Tab Selection with continuous sliding active indicator */}
        <div ref={tabContainerRef} className={styles.tabContainer} role="tablist" aria-label="Authentication mode">
          <span
            aria-hidden="true"
            className={`${styles.tabSlider} ${animateSlider ? styles.tabSliderAnimated : ''}`}
            style={{
              transform: `translate3d(${slider.left}px, 0, 0)`,
              width: slider.width,
              opacity: slider.ready ? 1 : 0,
            }}
          />
          <button
            ref={loginTabRef}
            type="button"
            role="tab"
            aria-selected={activeTab === 'login'}
            className={`${styles.tab} ${activeTab === 'login' ? styles.tabActive : ''}`}
            onClick={() => {
              setActiveTab('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            ref={registerTabRef}
            type="button"
            role="tab"
            aria-selected={activeTab === 'register'}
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
          <div className={styles.errorBanner} role="alert">
            <ShieldAlert size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Forms */}
        {activeTab === 'login' ? (
          <form onSubmit={handleLoginSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="login-email">
                <Mail size={12} /> Email Address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                className={styles.input}
                placeholder="e.g. yourname@college.edu"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="login-password">
                <Lock size={12} /> Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                className={styles.input}
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className={`btn btn-primary ${styles.submitBtn}`}
              disabled={loading}
              aria-busy={loading ? 'true' : undefined}
            >
              {loading ? (
                <>
                  <span className="neo-spinner" aria-hidden="true" />
                  <span>Signing In...</span>
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="reg-name">
                <UserIcon size={12} /> Full Name
              </label>
              <input
                id="reg-name"
                name="name"
                type="text"
                className={styles.input}
                placeholder="e.g. Aarav Sharma"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="reg-email">
                <Mail size={12} /> Email Address
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className={styles.input}
                placeholder="e.g. aarav@college.edu"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="reg-password">
                <Lock size={12} /> Password (Min. 6 chars)
              </label>
              <input
                id="reg-password"
                name="password"
                type="password"
                className={styles.input}
                placeholder="••••••••"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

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
                <label className={styles.label} htmlFor="reg-passcode" style={{ color: 'var(--accent)' }}>
                  <Key size={12} /> Admin Passcode
                </label>
                <input
                  id="reg-passcode"
                  type="password"
                  className={styles.input}
                  placeholder="Enter admin passcode"
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  required={showAdminPass}
                />
                <span className={styles.hintText}>
                  Enter your institution&apos;s bulletin poster passcode to unlock event publishing.
                </span>
              </div>
            )}

            <button
              type="submit"
              className={`btn btn-primary ${styles.submitBtn}`}
              disabled={loading}
              aria-busy={loading ? 'true' : undefined}
            >
              {loading ? (
                <>
                  <span className="neo-spinner" aria-hidden="true" />
                  <span>Creating Account...</span>
                </>
              ) : (
                'Register'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
