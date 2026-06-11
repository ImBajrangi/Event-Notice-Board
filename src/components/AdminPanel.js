import React, { useState, useEffect } from 'react';
import { Shield, Lock, Unlock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import styles from './AdminPanel.module.css';

export default function AdminPanel({ onNoticeCreated }) {
  const [authorized, setAuthorized] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  
  // Form fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('TECHNICAL');
  const [date, setDate] = useState('');
  const [venue, setVenue] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [contact, setContact] = useState('');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Check if authorized in current session
    const isAuth = sessionStorage.getItem('admin_authorized') === 'true';
    if (isAuth) setAuthorized(true);
  }, []);

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    if (passcode === 'admin123') {
      setAuthorized(true);
      setAuthError('');
      sessionStorage.setItem('admin_authorized', 'true');
    } else {
      setAuthError('Invalid passcode. Hint: admin123');
    }
  };

  const handleLogout = () => {
    setAuthorized(false);
    sessionStorage.removeItem('admin_authorized');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccess(false);

    if (!title || !date || !venue || !organizer || !contact || !description) {
      setFormError('Please fill out all fields.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/notices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          category,
          date,
          venue,
          organizer,
          contact,
          description,
          isFeatured,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create notice');
      }

      setSuccess(true);
      // Reset form fields
      setTitle('');
      setDate('');
      setVenue('');
      setOrganizer('');
      setContact('');
      setDescription('');
      setIsFeatured(false);

      if (onNoticeCreated) {
        onNoticeCreated();
      }
    } catch (err) {
      setFormError(err.message || 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!authorized) {
    return (
      <div className={styles.panelContainer}>
        <h2 className={styles.panelTitle}>
          <Shield size={24} className={styles.icon} />
          Admin Notice Board Console
        </h2>
        <form onSubmit={handleAuthSubmit} className={styles.authForm}>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              <Lock size={12} style={{ marginRight: 4 }} /> Enter Admin Passcode
            </label>
            <input
              type="password"
              className={styles.input}
              placeholder="e.g. admin123"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              required
            />
          </div>
          {authError && (
            <p className={styles.errorMsg}>
              <AlertTriangle size={14} /> {authError}
            </p>
          )}
          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            Authorize
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className={styles.panelContainer}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 className={styles.panelTitle} style={{ margin: 0 }}>
          <Unlock size={24} style={{ color: 'var(--accent-purple)' }} />
          Create Event Notice
        </h2>
        <button className="btn btn-secondary styles.logoutBtn" onClick={handleLogout}>
          Lock Console
        </button>
      </div>

      {success && (
        <div className={styles.successMsg} style={{ marginBottom: '1.5rem' }}>
          <CheckCircle2 size={18} /> Event Notice created successfully and published!
        </div>
      )}

      {formError && (
        <div className={styles.errorMsg} style={{ marginBottom: '1.5rem', background: 'rgba(239, 68, 68, 0.1)', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
          <AlertTriangle size={18} /> {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.noticeForm}>
        <div className={styles.formGroup}>
          <label className={styles.label}>Event Title</label>
          <input
            type="text"
            className={styles.input}
            placeholder="e.g. Annual Art Exhibition"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className={styles.row}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Category</label>
            <select
              className={styles.select}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="TECHNICAL">TECHNICAL</option>
              <option value="CULTURAL">CULTURAL</option>
              <option value="SPORTS">SPORTS</option>
              <option value="ACADEMIC">ACADEMIC</option>
              <option value="CAREER">CAREER</option>
              <option value="OTHER">OTHER</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Date & Time</label>
            <input
              type="datetime-local"
              className={styles.input}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Venue</label>
            <input
              type="text"
              className={styles.input}
              placeholder="e.g. Auditorium 1, Science Block"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Organizer (Department/Club)</label>
            <input
              type="text"
              className={styles.input}
              placeholder="e.g. Fine Arts Society"
              value={organizer}
              onChange={(e) => setOrganizer(e.target.value)}
              required
            />
          </div>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label}>Contact Email/Phone</label>
          <input
            type="text"
            className={styles.input}
            placeholder="e.g. artclub@college.edu or 555-0199"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            required
          />
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label}>Event Description</label>
          <textarea
            className={styles.textarea}
            placeholder="Provide detail on what this event is about, guidelines, requirements, etc."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
          />
          <span>Feature this event notice (displays in top carousel)</span>
        </label>

        <button 
          type="submit" 
          className={`btn btn-primary ${styles.submitBtn}`}
          disabled={submitting}
        >
          {submitting ? 'Publishing...' : 'Publish Notice'}
        </button>
      </form>
    </div>
  );
}
