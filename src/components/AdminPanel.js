import React, { useState, useEffect } from 'react';
import { Shield, Lock, Unlock, AlertTriangle, CheckCircle2, Image as ImageIcon } from 'lucide-react';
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
  const [image, setImage] = useState('');
  const [imageError, setImageError] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Check if authorized in current session
    const isAuth = sessionStorage.getItem('admin_authorized') === 'true';
    const savedPasscode = sessionStorage.getItem('admin_passcode');
    if (isAuth && savedPasscode) {
      setAuthorized(true);
    } else {
      setAuthorized(false);
      sessionStorage.removeItem('admin_authorized');
      sessionStorage.removeItem('admin_passcode');
    }
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (res.ok && data.authorized) {
        setAuthorized(true);
        setAuthError('');
        sessionStorage.setItem('admin_authorized', 'true');
        sessionStorage.setItem('admin_passcode', passcode);
      } else {
        setAuthError(data.error || 'Invalid passcode.');
      }
    } catch (err) {
      setAuthError('Failed to verify passcode. Please try again.');
    }
  };

  const handleLogout = () => {
    setAuthorized(false);
    sessionStorage.removeItem('admin_authorized');
    sessionStorage.removeItem('admin_passcode');
  };

  const convertToWebP = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            
            // Limit maximum dimension to 1200px to maintain high resolution but reasonable file sizes
            const MAX_WIDTH = 1200;
            const MAX_HEIGHT = 1200;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height = Math.round((height * MAX_WIDTH) / width);
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width = Math.round((width * MAX_HEIGHT) / height);
                height = MAX_HEIGHT;
              }
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            // Compress to WebP with 0.75 quality for optimal performance/size balance
            const webpDataUrl = canvas.toDataURL('image/webp', 0.75);
            
            // Calculate base64 string size in bytes
            const base64Content = webpDataUrl.substring(webpDataUrl.indexOf(',') + 1);
            const webpSizeBytes = Math.round(base64Content.length * 3 / 4);
            const limit = 1 * 1024 * 1024; // 1MB

            if (webpSizeBytes > limit) {
              reject(new Error('Compressed WebP image size exceeds the 1MB limit. Try a smaller image.'));
            } else {
              resolve(webpDataUrl);
            }
          } catch (err) {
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
    const file = e.target.files[0];
    setImageError('');
    
    if (!file) return;

    // Safety check: Don't read files larger than 10MB raw to avoid freezing the browser canvas
    const rawLimit = 10 * 1024 * 1024;
    if (file.size > rawLimit) {
      setImageError('Original image file is too large. Please select an image under 10MB.');
      return;
    }

    try {
      const webpUrl = await convertToWebP(file);
      setImage(webpUrl);
    } catch (err) {
      setImageError(err.message || 'Image processing failed.');
    }
  };

  const handleRemoveImage = () => {
    setImage('');
    setImageError('');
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
      const savedPasscode = sessionStorage.getItem('admin_passcode') || '';
      const res = await fetch('/api/notices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${savedPasscode}`,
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
          image: image || null,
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
      setImage('');
      setImageError('');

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

        <div className={styles.formGroup}>
          <label className={styles.label}>Event Image (Optional, Max 1MB)</label>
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
                  <span className={styles.uploadSubtext}>PNG, JPG, JPEG or WEBP up to 1MB</span>
                </label>
              </div>
            ) : (
              <div className={styles.previewContainer}>
                <div className={styles.previewImageContainer}>
                  <img src={image} alt="Event Preview" className={styles.previewImage} />
                </div>
                <button
                  type="button"
                  onClick={handleRemoveImage}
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
        >
          {submitting ? 'Publishing...' : 'Publish Notice'}
        </button>
      </form>
    </div>
  );
}
