'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, Shield, ClipboardList, Bell, BellRing } from 'lucide-react';
import styles from './page.module.css';

import NoticeCard from '@/components/NoticeCard';
import NoticeModal from '@/components/NoticeModal';
import NoticeCarousel from '@/components/NoticeCarousel';
import AdminPanel from '@/components/AdminPanel';
import AuthModal from '@/components/AuthModal';
import { fetchNoticesWithSWR, invalidateNoticesCache, writeCachedNotices } from '@/lib/cache';

const CATEGORIES = ['ALL', 'TECHNICAL', 'CULTURAL', 'SPORTS', 'ACADEMIC', 'CAREER', 'OTHER'];

export default function Home() {
  const [notices, setNotices] = useState([]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState('created-desc');

  // Modals & Panels state
  const [activeNotice, setActiveNotice] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // Notifications & Toasts State
  const [notificationPermission, setNotificationPermission] = useState('default');
  const [toast, setToast] = useState(null);

  // User Authentication State
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mounted, setMounted] = useState(false);

  const pushToast = useCallback((message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadNotices = useCallback((forceFresh = false) => {
    if (forceFresh) invalidateNoticesCache();
    fetchNoticesWithSWR(
      (data, isCache) => {
        setNotices(data);
        if (!isCache) {
          setLoading(false);
        }
      },
      (err) => {
        console.error('SWR fetch error:', err);
        setLoading(false);
      }
    );
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.authenticated ? data.user : null);
      }
    } catch {
      // No active session
    }
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setMounted(true);
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setNotificationPermission(Notification.permission);
      }
      loadNotices();
      void fetchCurrentUser();
    });
    return () => cancelAnimationFrame(raf);
  }, [loadNotices, fetchCurrentUser]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        invalidateNoticesCache();
        setCurrentUser(null);
        setShowAdmin(false);
        loadNotices(true);
        pushToast('Signed out cleanly.', 'success');
      }
    } catch (err) {
      console.error('Logout error:', err);
      pushToast('Sign out failed. Please try again.', 'error');
    } finally {
      setLoggingOut(false);
    }
  };

  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'denied') {
        pushToast(
          'Notifications are blocked in your browser settings. Allow notifications in site permissions and reload.',
          'error'
        );
        return;
      }
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission === 'granted') {
        new Notification('Notifications Enabled', {
          body: 'You will now receive alerts for new campus events!',
          icon: '/favicon.ico',
        });
        pushToast('Campus event alerts enabled.', 'success');
      }
    }
  };

  const showSystemNotification = useCallback((notice) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(notice.title, {
        body: `${notice.category} - ${notice.organizer}\nVenue: ${notice.venue}\nDate: ${new Date(notice.date).toLocaleDateString()}`,
        icon: '/favicon.ico',
        tag: notice.id,
      });

      notification.onclick = () => {
        window.focus();
        setActiveNotice(notice);
        notification.close();
      };
    }
  }, []);

  // Background polling for real-time updates (every 15s)
  useEffect(() => {
    const pollInterval = setInterval(() => {
      fetch(`/api/notices?t=${Date.now()}`, { cache: 'no-store' })
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error('Failed to fetch notices in background');
        })
        .then((newNotices) => {
          writeCachedNotices(newNotices);
          setNotices((prevNotices) => {
            if (prevNotices && prevNotices.length > 0) {
              const prevIds = new Set(prevNotices.map((n) => n.id));
              const freshNotices = newNotices.filter((n) => !prevIds.has(n.id));
              freshNotices.forEach((notice) => showSystemNotification(notice));
            }
            return newNotices;
          });
        })
        .catch((err) => console.warn('Background polling error:', err));
    }, 15000);

    return () => clearInterval(pollInterval);
  }, [showSystemNotification]);

  const activeNotices = useMemo(() => {
    const now = new Date();
    return notices.filter((n) => new Date(n.date) >= now);
  }, [notices]);

  const featuredNotices = useMemo(
    () => activeNotices.filter((n) => n.isFeatured),
    [activeNotices]
  );

  const filteredNotices = useMemo(() => {
    let processed = [...activeNotices];

    if (selectedCategory !== 'ALL') {
      processed = processed.filter((n) => n.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      processed = processed.filter(
        (n) =>
          n.title.toLowerCase().includes(query) ||
          n.description.toLowerCase().includes(query) ||
          n.venue.toLowerCase().includes(query) ||
          n.organizer.toLowerCase().includes(query)
      );
    }

    processed.sort((a, b) => {
      if (sortBy === 'date-asc') return new Date(a.date) - new Date(b.date);
      if (sortBy === 'date-desc') return new Date(b.date) - new Date(a.date);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return processed;
  }, [activeNotices, searchQuery, selectedCategory, sortBy]);

  const getCategoryCount = (cat) => {
    if (cat === 'ALL') return activeNotices.length;
    return activeNotices.filter((n) => n.category === cat).length;
  };

  const handleRegistrationChanged = (noticeId, nextCount, isRegistered) => {
    setNotices((prev) => {
      const next = prev.map((n) =>
        n.id === noticeId ? { ...n, registrationCount: nextCount, isRegistered } : n
      );
      writeCachedNotices(next);
      return next;
    });
    setActiveNotice((prev) =>
      prev && prev.id === noticeId
        ? { ...prev, registrationCount: nextCount, isRegistered }
        : prev
    );
    pushToast(isRegistered ? 'RSVP confirmed!' : 'RSVP cancelled.', 'success');
  };

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.dashboardBox}>
          {/* Header */}
          <header className={styles.header}>
            <div className={styles.brand}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: 'var(--accent)' }} />
                <span className="mono" style={{ fontSize: '10px', fontWeight: 'bold', letterSpacing: '1px' }}>
                  V1.1.0 / 2026
                </span>
              </div>
              <h1 className={styles.brandTitle}>Campus Notice Board</h1>
              <p className={styles.brandSubtitle}>High-contrast UI infrastructure for college events</p>
            </div>

            <div className={styles.headerActions}>
              {mounted &&
                typeof window !== 'undefined' &&
                'Notification' in window &&
                notificationPermission !== 'granted' && (
                  <button
                    type="button"
                    className={styles.notificationBtn}
                    onClick={requestNotificationPermission}
                    title={
                      notificationPermission === 'denied'
                        ? 'System Notifications Blocked (Check browser settings)'
                        : 'Enable System Notifications'
                    }
                  >
                    {notificationPermission === 'granted' ? (
                      <BellRing size={16} className={styles.bellActiveIcon} />
                    ) : (
                      <Bell size={16} />
                    )}
                    <span className={styles.notificationBtnText}>Enable Alerts</span>
                  </button>
                )}

              {currentUser ? (
                <>
                  <div className={styles.userProfile}>
                    <span className={styles.userName}>Hello, {currentUser.name}</span>
                    <span className={styles.userRole}>{currentUser.role}</span>
                  </div>

                  {currentUser.role === 'ADMIN' && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setShowAdmin(!showAdmin)}
                    >
                      <Shield size={16} />
                      <span>{showAdmin ? 'View Feed' : 'Admin Console'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-busy={loggingOut ? 'true' : undefined}
                  >
                    {loggingOut ? (
                      <>
                        <span className="neo-spinner" aria-hidden="true" />
                        <span>Signing out...</span>
                      </>
                    ) : (
                      'Logout'
                    )}
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-primary" onClick={() => setShowAuthModal(true)}>
                  Sign In
                </button>
              )}
            </div>
          </header>

          <div className={`${styles.bentoGrid} ${featuredNotices.length === 0 ? styles.noFeatured : ''}`}>
            {showAdmin ? (
              <div className={styles.bentoAdmin}>
                <AdminPanel
                  currentUser={currentUser}
                  onNoticeCreated={() => loadNotices(true)}
                  onToast={pushToast}
                />
              </div>
            ) : (
              <>
                {featuredNotices.length > 0 && (
                  <div className={styles.bentoCarousel}>
                    <NoticeCarousel
                      notices={featuredNotices}
                      onViewDetails={(notice) => setActiveNotice(notice)}
                    />
                  </div>
                )}

                <div className={styles.bentoSidebarStickyWrapper}>
                  <div className={styles.bentoSidebarControls}>
                    <div className={styles.searchBar}>
                      <Search size={16} className={styles.searchIcon} />
                      <input
                        type="text"
                        aria-label="Search campus events"
                        className={styles.searchInput}
                        placeholder="Search events..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div>
                      <p className={styles.filterLabel}>Categories</p>
                      <div className={styles.filterListVertical}>
                        {CATEGORIES.map((cat) => (
                          <button
                            type="button"
                            key={cat}
                            className={`${styles.filterPill} ${selectedCategory === cat ? styles.filterPillActive : ''}`}
                            onClick={() => setSelectedCategory(cat)}
                          >
                            <span>{cat}</span>
                            <span className={styles.pillCount}>{getCategoryCount(cat)}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className={styles.sortGroup}>
                      <label className={styles.filterLabel} htmlFor="sort-select">
                        Sort By
                      </label>
                      <select
                        id="sort-select"
                        className={styles.sortSelect}
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                      >
                        <option value="created-desc">Notice Date</option>
                        <option value="date-asc">Event Date (Soonest)</option>
                        <option value="date-desc">Event Date (Distant)</option>
                      </select>
                    </div>
                  </div>

                  <div className={styles.bentoSidebarStats}>
                    <h3 className={styles.statsTitle}>Campus Pulse</h3>
                    <div className={styles.statsRow}>
                      <span>Total Bulletins</span>
                      <span className={styles.statsValue}>{activeNotices.length}</span>
                    </div>
                    <div className={styles.statsRow}>
                      <span>Technical Tech</span>
                      <span className={styles.statsValue}>
                        {activeNotices.filter((n) => n.category === 'TECHNICAL').length}
                      </span>
                    </div>
                    <div className={styles.statsRow}>
                      <span>Cultural / Arts</span>
                      <span className={styles.statsValue}>
                        {activeNotices.filter((n) => n.category === 'CULTURAL').length}
                      </span>
                    </div>
                    <div className={styles.statsRow}>
                      <span>Sports Arena</span>
                      <span className={styles.statsValue}>
                        {activeNotices.filter((n) => n.category === 'SPORTS').length}
                      </span>
                    </div>
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '8px', fontWeight: 'bold' }}>
                        <span>SYSTEM INDEX</span>
                        <span>ACTIVE</span>
                      </div>
                      <div style={{ height: '6px', border: '1px solid var(--ink)', background: 'var(--canvas)' }}>
                        <div style={{ width: '100%', height: '100%', background: 'var(--accent)' }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className={styles.bentoNotices}>
                  <div className={styles.gridSectionTitle}>
                    <span>Bulletins Feed</span>
                    <span className={styles.gridHeadingCount}>
                      {filteredNotices.length} Active Notice{filteredNotices.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {loading && activeNotices.length === 0 ? (
                    <main className={styles.grid} aria-busy="true">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div key={idx} className={styles.skeletonCard}>
                          <div className={styles.skeletonBar} style={{ height: 18, width: '35%' }} />
                          <div className={styles.skeletonBar} style={{ height: 110, width: '100%' }} />
                          <div className={styles.skeletonBar} style={{ height: 22, width: '75%' }} />
                          <div className={styles.skeletonBar} style={{ height: 14, width: '90%' }} />
                        </div>
                      ))}
                    </main>
                  ) : filteredNotices.length > 0 ? (
                    <main className={styles.grid}>
                      {filteredNotices.map((notice) => (
                        <NoticeCard
                          key={notice.id}
                          notice={notice}
                          onView={(n) => setActiveNotice(n)}
                        />
                      ))}
                    </main>
                  ) : (
                    <div className={styles.emptyState}>
                      <ClipboardList size={32} className={styles.emptyStateIcon} />
                      <h3 className={styles.emptyStateTitle}>No bulletins</h3>
                      <p className={styles.emptyStateText}>
                        No event matches search query or filter.
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {activeNotice && (
        <NoticeModal
          notice={activeNotice}
          currentUser={currentUser}
          onClose={() => setActiveNotice(null)}
          onRegistrationChanged={handleRegistrationChanged}
        />
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onLoginSuccess={(user) => {
            setCurrentUser(user);
            loadNotices(true);
            pushToast(`Welcome, ${user.name}!`, 'success');
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className={`${styles.toastBanner} ${toast.tone === 'error' ? styles.toastError : styles.toastSuccess}`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
