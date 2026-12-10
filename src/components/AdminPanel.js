/* eslint-disable @next/next/no-img-element */
import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Star,
  Users,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import styles from './AdminPanel.module.css';

function toLocalDatetimeInput(isoOrDate) {
  if (!isoOrDate) return '';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminPanel({ currentUser, onNoticeCreated, onToast }) {
  const isSessionAdmin = currentUser?.role === 'ADMIN';
  const [passcodeAuthorized, setPasscodeAuthorized] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [verifying, setVerifying] = useState(false);

  const authorized = isSessionAdmin || passcodeAuthorized;

  // Form fields (create or edit)
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('TECHNICAL');
  const [date, setDate] = useState('');
  const [venue, setVenue] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [contact, setContact] = useState('');
  const [capacity, setCapacity] = useState('');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [image, setImage] = useState('');
  const [imageError, setImageError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  // Admin inventory list (includes upcoming + past events)
  const [adminNotices, setAdminNotices] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [busyAction, setBusyAction] = useState(null); // e.g. { id, type: 'delete' | 'feature' }

  // Event attendees roster state (per notice)
  const [expandedAttendeesId, setExpandedAttendeesId] = useState(null);
  const [attendeesByNotice, setAttendeesByNotice] = useState({});
  const [loadingAttendeesId, setLoadingAttendeesId] = useState(null);

  // Registered user accounts state
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');

  const getAuthHeaders = useCallback(() => {
    const savedPasscode = typeof window !== 'undefined' ? sessionStorage.getItem('admin_passcode') : '';
    return {
      'Content-Type': 'application/json',
      ...(savedPasscode ? { Authorization: `Bearer ${savedPasscode}` } : {}),
    };
  }, []);

  const loadAdminInventory = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch(`/api/notices?includePast=1&t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const rows = await res.json();
        setAdminNotices(rows);
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadRegisteredUsers = useCallback(async () => {
    setLoadingUsers(true);
    setUsersError('');
    try {
      const res = await fetch(`/api/users?t=${Date.now()}`, {
        cache: 'no-store',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load registered users.');
      }
      setRegisteredUsers(data.users || []);
    } catch (err) {
      setUsersError(err.message || 'Failed to load registered users.');
    } finally {
      setLoadingUsers(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    if (!authorized) return;
    const raf = requestAnimationFrame(() => {
      void loadAdminInventory();
      void loadRegisteredUsers();
    });
    return () => cancelAnimationFrame(raf);
  }, [authorized, loadAdminInventory, loadRegisteredUsers]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (verifying) return;
    setAuthError('');
    setVerifying(true);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (res.ok && data.authorized) {
        setPasscodeAuthorized(true);
        sessionStorage.setItem('admin_passcode', passcode);
      } else {
        setAuthError(data.error || 'Invalid passcode.');
      }
    } catch {
      setAuthError('Failed to verify passcode. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('TECHNICAL');
    setDate('');
    setVenue('');
    setOrganizer('');
    setContact('');
    setCapacity('');
    setDescription('');
    setIsFeatured(false);
    setImage('');
    setImageError('');
    setFormError('');
  };

  const startEdit = (notice) => {
    setEditingId(notice.id);
    setTitle(notice.title);
    setCategory(notice.category);
    setDate(toLocalDatetimeInput(notice.date));
    setVenue(notice.venue);
    setOrganizer(notice.organizer);
    setContact(notice.contact);
    setCapacity(notice.capacity ? String(notice.capacity) : '');
    setDescription(notice.description);
    setIsFeatured(Boolean(notice.isFeatured));
    setImage(notice.image || '');
    setImageError('');
    setFormError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const convertToWebP = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const MAX_DIM = 1200;
            let width = img.width;
            let height = img.height;

            if (width > height && width > MAX_DIM) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else if (height > MAX_DIM) {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const webpDataUrl = canvas.toDataURL('image/webp', 0.78);
            const base64Content = webpDataUrl.substring(webpDataUrl.indexOf(',') + 1);
            const webpSizeBytes = Math.round((base64Content.length * 3) / 4);

            if (webpSizeBytes > 1024 * 1024) {
              reject(new Error('Compressed WebP image size exceeds 1MB. Try a smaller image.'));
            } else {
              resolve(webpDataUrl);
            }
          } catch {
            reject(new Error('Failed to process and compress image.'));
          }
        };
        img.onerror = () => reject(new Error('Failed to load image resource.'));
        img.src = event.target.result;
      };
      reader.onerror = () => reject(new Error('Failed to read selected file.'));
      reader.readAsDataURL(file);
    });
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    setImageError('');
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setImageError('Original image file is too large (max 10MB).');
      return;
    }

    try {
      const webpUrl = await convertToWebP(file);
      setImage(webpUrl);
    } catch (err) {
      setImageError(err.message || 'Image processing failed.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setSuccess('');

    if (!title.trim() || !date || !venue.trim() || !organizer.trim() || !contact.trim() || !description.trim()) {
      setFormError('Please fill out all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = editingId ? `/api/notices/${encodeURIComponent(editingId)}` : '/api/notices';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title,
          category,
          date,
          venue,
          organizer,
          contact,
          capacity: capacity ? Number(capacity) : null,
          description,
          isFeatured,
          image: image || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save event notice');
      }

      const msg = editingId
        ? 'Event notice updated successfully!'
        : 'Event notice created and published!';
      setSuccess(msg);
      resetForm();
      await loadAdminInventory();
      if (onNoticeCreated) onNoticeCreated();
      if (onToast) onToast(msg, 'success');
    } catch (err) {
      setFormError(err.message || 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleFeatured = async (notice) => {
    if (busyAction) return;
    setBusyAction({ id: notice.id, type: 'feature' });
    try {
      const res = await fetch(`/api/notices/${encodeURIComponent(notice.id)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ isFeatured: !notice.isFeatured }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Update failed');
      }
      await loadAdminInventory();
      if (onNoticeCreated) onNoticeCreated();
      if (onToast) {
        onToast(
          !notice.isFeatured ? `"${notice.title}" featured in carousel.` : `"${notice.title}" removed from carousel.`,
          'success'
        );
      }
    } catch (err) {
      if (onToast) onToast(err.message || 'Update failed', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async (notice) => {
    if (busyAction) return;
    setBusyAction({ id: notice.id, type: 'delete' });
    try {
      const res = await fetch(`/api/notices/${encodeURIComponent(notice.id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Delete failed');
      }
      if (editingId === notice.id) resetForm();
      await loadAdminInventory();
      if (onNoticeCreated) onNoticeCreated();
      if (onToast) onToast(`Deleted "${notice.title}".`, 'success');
    } catch (err) {
      if (onToast) onToast(err.message || 'Delete failed', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleAttendees = async (noticeId) => {
    if (expandedAttendeesId === noticeId) {
      setExpandedAttendeesId(null);
      return;
    }
    if (loadingAttendeesId) return;
    setLoadingAttendeesId(noticeId);
    try {
      const res = await fetch(`/api/notices/${encodeURIComponent(noticeId)}/register`, {
        cache: 'no-store',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load attendees');
      setAttendeesByNotice((prev) => ({
        ...prev,
        [noticeId]: data.attendees || [],
      }));
      setExpandedAttendeesId(noticeId);
    } catch (err) {
      if (onToast) onToast(err.message || 'Could not load attendees.', 'error');
    } finally {
      setLoadingAttendeesId(null);
    }
  };

  const filteredUsers = registeredUsers.filter((u) => {
    if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase();
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    }
    return true;
  });

  if (!authorized) {
    return (
      <div className={styles.panelContainer}>
        <h2 className={styles.panelTitle}>
          <Shield size={24} className={styles.icon} />
          Admin Notice Board Console
        </h2>
        <form onSubmit={handleAuthSubmit} className={styles.authForm}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="admin-passcode-input">
              <Lock size={12} style={{ marginRight: 4 }} /> Enter Admin Passcode
            </label>
            <input
              id="admin-passcode-input"
              type="password"
              className={styles.input}
              placeholder="Enter passcode"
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
          <button
            type="submit"
            className="btn btn-primary"
            style={{ alignSelf: 'flex-start' }}
            disabled={verifying}
            aria-busy={verifying ? 'true' : undefined}
          >
            {verifying ? (
              <>
                <span className="neo-spinner" aria-hidden="true" />
                <span>Verifying...</span>
              </>
            ) : (
              'Authorize'
            )}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className={styles.panelContainer}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 className={styles.panelTitle} style={{ margin: 0 }}>
          <Unlock size={24} style={{ color: 'var(--accent)' }} />
          {editingId ? 'Edit Event Notice' : 'Create Event Notice'}
        </h2>
        {editingId && (
          <button type="button" className="btn btn-secondary" onClick={resetForm}>
            Cancel Edit
          </button>
        )}
      </div>

      {success && (
        <div className={styles.successMsg} style={{ marginBottom: '1.5rem' }}>
          <CheckCircle2 size={18} /> {success}
        </div>
      )}

      {formError && (
        <div className={styles.errorMsg} style={{ marginBottom: '1.5rem', background: 'rgba(239, 68, 68, 0.1)', padding: '0.75rem 1rem', borderRadius: '4px', border: '2px solid var(--accent)' }}>
          <AlertTriangle size={18} /> {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.noticeForm}>
        <div className={styles.row}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="notice-title">Event Title</label>
            <input
              id="notice-title"
              type="text"
              className={styles.input}
              placeholder="e.g. Annual Art Exhibition"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="notice-capacity">Max Capacity (Optional)</label>
            <input
              id="notice-capacity"
              type="number"
              min={1}
              max={100000}
              className={styles.input}
              placeholder="Leave blank for unlimited"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="notice-category">Category</label>
            <select
              id="notice-category"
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
            <label className={styles.label} htmlFor="notice-date">Date &amp; Time</label>
            <input
              id="notice-date"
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
            <label className={styles.label} htmlFor="notice-venue">Venue</label>
            <input
              id="notice-venue"
              type="text"
              className={styles.input}
              placeholder="e.g. Auditorium 1, Science Block"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="notice-organizer">Organizer (Department/Club)</label>
            <input
              id="notice-organizer"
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
          <label className={styles.label} htmlFor="notice-contact">Contact Email/Phone</label>
          <input
            id="notice-contact"
            type="text"
            className={styles.input}
            placeholder="e.g. artclub@college.edu or 9876543210"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            required
          />
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label} htmlFor="notice-desc">Event Description</label>
          <textarea
            id="notice-desc"
            className={styles.textarea}
            placeholder="Provide details on schedule, eligibility, requirements, etc."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label}>Event Image (Auto-converted to WebP, Max 1MB)</label>
          <div className={styles.imageUploadWrapper}>
            {!image ? (
              <div className={styles.dropzone}>
                <input
                  type="file"
                  id="event-image-input"
                  accept="image/*"
                  onChange={handleImageChange}
                  className={styles.fileInput}
                />
                <label htmlFor="event-image-input" className={styles.dropzoneLabel}>
                  <ImageIcon size={20} className={styles.uploadIcon} />
                  <span className={styles.uploadText}>Choose Image File</span>
                  <span className={styles.uploadSubtext}>PNG, JPG, JPEG or WEBP</span>
                </label>
              </div>
            ) : (
              <div className={styles.previewContainer}>
                <div className={styles.previewImageContainer}>
                  <img src={image} alt="Event Preview" className={styles.previewImage} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImage('');
                    setImageError('');
                  }}
                  className={`btn btn-secondary ${styles.removeImageBtn}`}
                >
                  Remove Image
                </button>
              </div>
            )}
            {imageError && <p className={styles.imageErrorText}>{imageError}</p>}
          </div>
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
          aria-busy={submitting ? 'true' : undefined}
        >
          {submitting ? (
            <>
              <span className="neo-spinner" aria-hidden="true" />
              <span>{editingId ? 'Updating...' : 'Publishing...'}</span>
            </>
          ) : editingId ? (
            'Save Changes'
          ) : (
            'Publish Notice'
          )}
        </button>
      </form>

      {/* Manage Existing Notices */}
      <div className={styles.manageSection}>
        <div className={styles.manageHeader}>
          <h3 className={styles.panelTitle} style={{ fontSize: '1.2rem', margin: 0 }}>
            Manage Campus Notices ({adminNotices.length})
          </h3>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadAdminInventory}
            disabled={loadingList}
            aria-busy={loadingList ? 'true' : undefined}
          >
            {loadingList ? (
              <>
                <span className="neo-spinner" aria-hidden="true" />
                <span>Refreshing...</span>
              </>
            ) : (
              'Refresh List'
            )}
          </button>
        </div>

        <div className={styles.manageList}>
          {adminNotices.map((n) => {
            const isPast = new Date(n.date) < new Date();
            const isFeatBusy = busyAction?.id === n.id && busyAction?.type === 'feature';
            const isDelBusy = busyAction?.id === n.id && busyAction?.type === 'delete';
            const isAttBusy = loadingAttendeesId === n.id;
            const isAttExpanded = expandedAttendeesId === n.id;
            const attendeesList = attendeesByNotice[n.id] || [];

            return (
              <div key={n.id} className={styles.manageRow}>
                <div className={styles.manageInfo}>
                  <strong>
                    {n.title} {isPast ? '(PAST)' : ''}
                  </strong>
                  <span className={styles.manageMeta}>
                    {n.category} • {new Date(n.date).toLocaleString()} • {n.venue} •{' '}
                    {n.registrationCount ?? 0}
                    {n.capacity ? `/${n.capacity}` : ''} RSVPs
                  </span>
                </div>
                <div className={styles.manageActions}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.45rem 0.75rem', fontSize: '0.75rem' }}
                    disabled={Boolean(busyAction) || Boolean(loadingAttendeesId)}
                    aria-busy={isAttBusy ? 'true' : undefined}
                    onClick={() => handleToggleAttendees(n.id)}
                  >
                    {isAttBusy ? (
                      <>
                        <span className="neo-spinner" aria-hidden="true" />
                        <span>Loading...</span>
                      </>
                    ) : (
                      <>
                        <Users size={14} />
                        <span>Attendees ({n.registrationCount ?? 0})</span>
                        {isAttExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.45rem 0.75rem', fontSize: '0.75rem' }}
                    disabled={Boolean(busyAction)}
                    aria-busy={isFeatBusy ? 'true' : undefined}
                    onClick={() => handleToggleFeatured(n)}
                  >
                    {isFeatBusy ? (
                      <>
                        <span className="neo-spinner" aria-hidden="true" />
                        <span>Updating...</span>
                      </>
                    ) : (
                      <>
                        <Star size={14} />
                        <span>{n.isFeatured ? 'Unfeature' : 'Feature'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.45rem 0.75rem', fontSize: '0.75rem' }}
                    disabled={Boolean(busyAction)}
                    onClick={() => startEdit(n)}
                  >
                    <Pencil size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ padding: '0.45rem 0.75rem', fontSize: '0.75rem' }}
                    disabled={Boolean(busyAction)}
                    aria-busy={isDelBusy ? 'true' : undefined}
                    onClick={() => handleDelete(n)}
                  >
                    {isDelBusy ? (
                      <>
                        <span className="neo-spinner" aria-hidden="true" />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </>
                    )}
                  </button>
                </div>

                {isAttExpanded && (
                  <div className={styles.attendeesBox}>
                    {attendeesList.length > 0 ? (
                      attendeesList.map((att) => (
                        <div key={att.id} className={styles.attendeeItem}>
                          <div>
                            <strong>{att.attendeeName}</strong>{' '}
                            <span className="mono" style={{ fontSize: '0.75rem' }}>
                              ({att.attendeeEmail})
                            </span>
                          </div>
                          <div className={styles.manageMeta}>
                            {att.department ? `${att.department} • ` : ''}
                            {new Date(att.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))
                    ) : (
                      <span className={styles.manageMeta}>No students have RSVP&apos;d for this event yet.</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Registered User Accounts Directory */}
      <div className={styles.manageSection}>
        <div className={styles.manageHeader}>
          <h3 className={styles.panelTitle} style={{ fontSize: '1.2rem', margin: 0 }}>
            <Users size={20} />
            <span>Registered Users ({registeredUsers.length})</span>
          </h3>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadRegisteredUsers}
            disabled={loadingUsers}
            aria-busy={loadingUsers ? 'true' : undefined}
          >
            {loadingUsers ? (
              <>
                <span className="neo-spinner" aria-hidden="true" />
                <span>Refreshing...</span>
              </>
            ) : (
              'Refresh Users'
            )}
          </button>
        </div>

        <div className={styles.userControls}>
          <div className={`${styles.formGroup} ${styles.userSearch}`}>
            <label className={styles.label} htmlFor="admin-user-search">Search Users</label>
            <input
              id="admin-user-search"
              type="text"
              className={styles.input}
              placeholder="Search by name or email..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="admin-user-role">Role</label>
            <select
              id="admin-user-role"
              className={styles.select}
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
            >
              <option value="ALL">ALL ROLES ({registeredUsers.length})</option>
              <option value="USER">STUDENTS ({registeredUsers.filter((u) => u.role === 'USER').length})</option>
              <option value="ADMIN">ADMINS ({registeredUsers.filter((u) => u.role === 'ADMIN').length})</option>
            </select>
          </div>
        </div>

        {usersError && (
          <p className={styles.errorMsg} style={{ marginBottom: '1rem' }}>
            <AlertTriangle size={14} /> {usersError}
          </p>
        )}

        <div className={styles.manageList}>
          {filteredUsers.length > 0 ? (
            filteredUsers.map((u) => (
              <div key={u.id} className={styles.manageRow}>
                <div className={styles.manageInfo}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong>{u.name}</strong>
                    <span
                      className={`${styles.roleBadge} ${
                        u.role === 'ADMIN' ? styles.roleBadgeAdmin : styles.roleBadgeUser
                      }`}
                    >
                      {u.role}
                    </span>
                  </div>
                  <span className={styles.manageMeta}>
                    {u.email} • Joined {new Date(u.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className={styles.manageMeta}>
                  {u.rsvpCount} RSVP{u.rsvpCount !== 1 ? 's' : ''}
                  {u.role === 'ADMIN' ? ` • ${u.noticesCount} Posted` : ''}
                </div>
              </div>
            ))
          ) : (
            <span className={styles.manageMeta}>
              {loadingUsers ? 'Loading registered accounts...' : 'No matching registered users found.'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
