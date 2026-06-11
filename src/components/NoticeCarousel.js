import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar, MapPin } from 'lucide-react';
import styles from './NoticeCarousel.module.css';

export default function NoticeCarousel({ notices, onViewDetails }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const autoplayTimerRef = useRef(null);

  useEffect(() => {
    // Autoplay featured events
    if (notices.length > 1 && !isHovering) {
      autoplayTimerRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % notices.length);
      }, 5000);
    }

    return () => {
      if (autoplayTimerRef.current) clearInterval(autoplayTimerRef.current);
    };
  }, [notices.length, isHovering]);

  if (!notices || notices.length === 0) return null;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + notices.length) % notices.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % notices.length);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <section 
      className={styles.carouselSection}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      aria-label="Featured events carousel"
    >
      <h2 className={styles.carouselHeading}>Featured Events</h2>
      
      <div className={styles.carouselContainer}>
        <div 
          className={styles.carouselTrack}
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {notices.map((notice) => (
            <div key={notice.id} className={styles.carouselSlide}>
              <div className={styles.slideContent}>
                <div className={styles.slideMeta}>
                  <span className={styles.categoryTag}>{notice.category}</span>
                  <span className={styles.dateText}>
                    <Calendar size={12} style={{ marginRight: 4, display: 'inline' }} />
                    {formatDate(notice.date)}
                  </span>
                </div>
                
                <h3 className={styles.slideTitle}>{notice.title}</h3>
                <p className={styles.slideDescription}>{notice.description}</p>
                
                <span className={styles.slideVenue}>
                  <MapPin size={12} />
                  {notice.venue}
                </span>

                <button 
                  className={`btn btn-primary ${styles.slideAction}`}
                  onClick={() => onViewDetails(notice)}
                  aria-label={`View featured event details: ${notice.title}`}
                >
                  View Details & Register
                </button>
              </div>

              {notice.image && (
                <div className={styles.slideImageContainer}>
                  <img src={notice.image} alt={notice.title} className={styles.slideImage} />
                </div>
              )}
            </div>
          ))}
        </div>

        {notices.length > 1 && (
          <>
            <button 
              className={`${styles.navButton} ${styles.prevBtn}`}
              onClick={handlePrev}
              aria-label="Previous slide"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              className={`${styles.navButton} ${styles.nextBtn}`}
              onClick={handleNext}
              aria-label="Next slide"
            >
              <ChevronRight size={20} />
            </button>

            <div className={styles.indicators}>
              {notices.map((_, index) => (
                <button
                  key={index}
                  className={`${styles.indicator} ${index === currentIndex ? styles.indicatorActive : ''}`}
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
