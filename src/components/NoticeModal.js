/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from 'react';
import { X, Calendar, MapPin, Briefcase, Mail, CheckCircle2, Users, AlertTriangle } from 'lucide-react';
import styles from './NoticeModal.module.css';

export default function NoticeModal({ notice, currentUser, onClose, onRegistrationChanged }) {
  const [registered, setRegistered] = useState(Boolean(notice?.isRegistered));
  const [count, setCount] = useState(notice?.registrationCount ?? 0);
  const [capacity, setCapacity] = useState(notice?.capacity ?? null);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!notice?.id) return;
    let active = true;
    fetch(`/api/notices/${encodeURIComponent(notice.id)}/register`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setCount(data.count ?? 0);
        setCapacity(data.capacity ?? null);
        setRegistered(Boolean(data.isRegistered));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [notice?.id]);

  if (!notice) return null;

  const { title, description, category, date, venue, organizer, contact } = notice;

  const eventDate = new Date(date);
  const formattedDate = eventDate.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const formattedTime = eventDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isFull = Boolean(capacity && count >= capacity && !registered);

  const handleRegister = async () => {
    if (loading || registered || isFull) return;
    setError('');

    if (!currentUser && (!guestName.trim() || !guestEmail.trim())) {
      setError('Enter your name and email address below to RSVP.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/notices/${encodeURIComponent(notice.id)}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: currentUser?.name || guestName,
          email: currentUser?.email || guestEmail,
          department,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to register');

      setRegistered(true);
      setCount(data.count);
      if (onRegistrationChanged) {
        onRegistrationChanged(notice.id, data.count, true);
      }
    } catch (err) {
      setError(err.message || 'Could not complete registration.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRsvp = async () => {
    if (loading || !registered) return;
    setError('');
    setLoading(true);
    try {
      const emailParam = !currentUser && guestEmail ? `?email=${encodeURIComponent(guestEmail)}` : '';
      const res = await fetch(`/api/notices/${encodeURIComponent(notice.id)}/register${emailParam}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to cancel RSVP');

      setRegistered(false);
      setCount(data.count);
      if (onRegistrationChanged) {
        onRegistrationChanged(notice.id, data.count, false);
      }
    } catch (err) {
      setError(err.message || 'Could not cancel registration.');
    } finally {
      setLoading(false);
    }
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={handleOverlayClick} role="dialog" aria-modal="true" aria-labelledby="notice-modal-title">
      <div className={styles.modalContent}>
        <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Close modal">
          <X size={18} />
        </button>

        {notice.image && (
          <div className={styles.modalImageContainer}>
            <img src={notice.image} alt={title} className={styles.modalImage} />
          </div>
        )}

        <div className={styles.modalBody}>
          <div className={styles.headerInfo}>
            <span className={styles.category}>{category}</span>
            <h2 id="notice-modal-title" className={styles.title}>
              {title}
            </h2>
          </div>

          <div className={styles.gridDetails}>
            <div className={styles.detailItem}>
              <div className={styles.iconContainer}>
                <Calendar size={18} />
              </div>
              <div>
                <p className={styles.detailLabel}>Date &amp; Time</p>
                <p className={styles.detailValue}>{formattedDate}</p>
                <p className={styles.monoDetail}>{formattedTime}</p>
              </div>
            </div>

            <div className={styles.detailItem}>
              <div className={styles.iconContainer}>
                <MapPin size={18} />
              </div>
              <div>
                <p className={styles.detailLabel}>Venue</p>
                <p className={styles.detailValue}>{venue}</p>
              </div>
            </div>

            <div className={styles.detailItem}>
              <div className={styles.iconContainer}>
                <Briefcase size={18} />
              </div>
              <div>
                <p className={styles.detailLabel}>Organized By</p>
                <p className={styles.detailValue}>{organizer}</p>
              </div>
            </div>

            <div className={styles.detailItem}>
              <div className={styles.iconContainer}>
                <Mail size={18} />
              </div>
              <div>
                <p className={styles.detailLabel}>Contact</p>
                <p className={styles.monoDetail}>{contact}</p>
              </div>
            </div>
          </div>

          <div className={styles.descriptionSection}>
            <h3 className={styles.sectionHeading}>Event Description</h3>
            <p className={styles.descriptionText}>{description}</p>
          </div>

          <div className={styles.rsvpBanner}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.85rem' }}>
                <Users size={16} />
                {capacity ? `${count} / ${capacity} Seats Reserved` : `${count} Attendees Registered`}
              </span>
              {registered && (
                <span className="mono" style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700 }}>
                  RSVP CONFIRMED
                </span>
              )}
            </div>

            {!currentUser && !registered && !isFull && (
              <div className={styles.rsvpGuestGrid}>
                <input
                  type="text"
                  className={styles.rsvpInput}
                  placeholder="Your Full Name"
                  aria-label="Attendee name"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                />
                <input
                  type="email"
                  className={styles.rsvpInput}
                  placeholder="College Email"
                  aria-label="Attendee email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                />
              </div>
            )}

            {!registered && !isFull && (
              <input
                type="text"
                className={styles.rsvpInput}
                placeholder="Department / Year (optional, e.g. CSE 3rd Year)"
                aria-label="Department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            )}

            {error && (
              <p style={{ color: 'var(--accent)', fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <AlertTriangle size={14} /> {error}
              </p>
            )}
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>

          {registered ? (
            <>
              <button type="button" className={`btn ${styles.registerBtnRegistered}`} disabled>
                <CheckCircle2 size={16} />
                <span>Registered!</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCancelRsvp}
                disabled={loading}
                aria-busy={loading ? 'true' : undefined}
              >
                {loading ? (
                  <>
                    <span className="neo-spinner" aria-hidden="true" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  'Cancel RSVP'
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`btn ${styles.registerBtn}`}
              onClick={handleRegister}
              disabled={loading || isFull}
              aria-busy={loading ? 'true' : undefined}
            >
              {loading ? (
                <>
                  <span className="neo-spinner" aria-hidden="true" />
                  <span>Registering...</span>
                </>
              ) : isFull ? (
                'Event Full'
              ) : (
                'RSVP / Register'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
