import React, { useEffect, useState } from 'react';
import { X, Calendar, MapPin, Briefcase, Mail, CheckCircle2 } from 'lucide-react';
import styles from './NoticeModal.module.css';

export default function NoticeModal({ notice, onClose }) {
  const [registered, setRegistered] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Disable body scroll when modal is open
    document.body.style.overflow = 'hidden';
    
    // Close on Escape key press
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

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

  const handleRegister = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setRegistered(true);
    }, 800);
  };

  // Close on backdrop click
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={handleOverlayClick} role="dialog" aria-modal="true">
      <div className={styles.modalContent}>
        <button className={styles.closeButton} onClick={onClose} aria-label="Close modal">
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
            <h2 className={styles.title}>{title}</h2>
          </div>

          <div className={styles.gridDetails}>
            <div className={styles.detailItem}>
              <div className={styles.iconContainer}>
                <Calendar size={18} />
              </div>
              <div>
                <p className={styles.detailLabel}>Date & Time</p>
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
        </div>

        <div className={styles.modalFooter}>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button 
            className={`btn ${styles.registerBtn}`}
            onClick={handleRegister} 
            disabled={registered || loading}
          >
            {loading ? (
              'Registering...'
            ) : registered ? (
              <>
                <CheckCircle2 size={16} />
                Registered!
              </>
            ) : (
              'RSVP / Register'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
