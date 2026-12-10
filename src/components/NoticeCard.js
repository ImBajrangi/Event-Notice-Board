/* eslint-disable @next/next/no-img-element */
import React from 'react';
import { Calendar, MapPin, Users } from 'lucide-react';
import styles from './NoticeCard.module.css';

export default function NoticeCard({ notice, onView }) {
  const {
    title,
    description,
    category,
    date,
    venue,
    organizer,
    isFeatured,
    registrationCount = 0,
    capacity,
    isRegistered,
  } = notice;

  const eventDate = new Date(date);
  const formattedDate = eventDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const formattedTime = eventDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`${styles.card} ${isFeatured ? styles.cardFeatured : ''}`}>
      {isFeatured && <div className={styles.featuredIndicator}>FEATURED</div>}
      <div className={styles.cardHeader}>
        <span className={styles.categoryBadge} data-category={category}>
          {category}
        </span>
      </div>

      {notice.image && (
        <div className={styles.cardImageContainer}>
          <img src={notice.image} alt={title} className={styles.cardImage} loading="lazy" />
        </div>
      )}

      <div>
        <h3 className={styles.title} title={title}>
          {title}
        </h3>

        <div className={styles.metaList}>
          <div className={styles.metaItem}>
            <Calendar size={14} className={styles.metaIcon} />
            <span>
              {formattedDate} at {formattedTime}
            </span>
          </div>
          <div className={styles.metaItem}>
            <MapPin size={14} className={styles.metaIcon} />
            <span>{venue}</span>
          </div>
          <div className={styles.metaItem}>
            <Users size={14} className={styles.metaIcon} />
            <span>
              {capacity ? `${registrationCount} / ${capacity} spots` : `${registrationCount} attending`}
              {isRegistered ? ' • Registered' : ''}
            </span>
          </div>
        </div>

        <p className={styles.description}>{description}</p>
      </div>

      <div className={styles.footer}>
        <span className={styles.organizer} title={organizer}>
          By: {organizer}
        </span>
        <button
          type="button"
          className={styles.actionBtn}
          onClick={() => onView(notice)}
          aria-label={`View details of event: ${title}`}
        >
          View Details
        </button>
      </div>
    </div>
  );
}
