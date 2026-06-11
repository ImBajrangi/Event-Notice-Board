'use client';

import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, Plus, Shield, ClipboardList } from 'lucide-react';
import styles from './page.module.css';

import NoticeCard from '@/components/NoticeCard';
import NoticeModal from '@/components/NoticeModal';
import NoticeCarousel from '@/components/NoticeCarousel';
import AdminPanel from '@/components/AdminPanel';
import { fetchNoticesWithSWR } from '@/lib/cache';

export default function Home() {
  const [notices, setNotices] = useState([]);
  const [filteredNotices, setFilteredNotices] = useState([]);
  const [featuredNotices, setFeaturedNotices] = useState([]);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState('created-desc');
  
  // Modals & Panels state
  const [activeNotice, setActiveNotice] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load notices
  useEffect(() => {
    // Fetch notices using SWR caching strategy
    loadNotices();
  }, []);

  const loadNotices = () => {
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
  };

  // Process filters, searches, and sorts whenever data or options change
  useEffect(() => {
    // 1. Featured notices
    const featured = notices.filter(n => n.isFeatured);
    setFeaturedNotices(featured);

    // 2. Main notices filtering
    let processed = [...notices];

    // Category filter
    if (selectedCategory !== 'ALL') {
      processed = processed.filter(n => n.category === selectedCategory);
    }

    // Search query filter (search in title, description, venue, and organizer)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      processed = processed.filter(
        n =>
          n.title.toLowerCase().includes(query) ||
          n.description.toLowerCase().includes(query) ||
          n.venue.toLowerCase().includes(query) ||
          n.organizer.toLowerCase().includes(query)
      );
    }

    // Sorting
    processed.sort((a, b) => {
      if (sortBy === 'date-asc') {
        return new Date(a.date) - new Date(b.date);
      }
      if (sortBy === 'date-desc') {
        return new Date(b.date) - new Date(a.date);
      }
      // Default: created-desc (Newest notice first)
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    setFilteredNotices(processed);
  }, [notices, searchQuery, selectedCategory, sortBy]);



  // Categories helper to display counts
  const categories = ['ALL', 'TECHNICAL', 'CULTURAL', 'SPORTS', 'ACADEMIC', 'CAREER', 'OTHER'];
  const getCategoryCount = (cat) => {
    if (cat === 'ALL') return notices.length;
    return notices.filter(n => n.category === cat).length;
  };

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.dashboardBox}>
          
          {/* Header */}
          <header className={styles.header}>
            <div className={styles.brand}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: 'var(--accent)' }}></div>
                <span className="mono" style={{ fontSize: '10px', fontWeight: 'bold', letterSpacing: '1px' }}>V1.0.5 / 2026</span>
              </div>
              <h1 className={styles.brandTitle}>Campus Notice Board</h1>
              <p className={styles.brandSubtitle}>High-contrast UI infrastructure for college events</p>
            </div>
          
            <div className={styles.headerActions}>
              <button 
                className="btn btn-primary" 
                onClick={() => setShowAdmin(!showAdmin)}
              >
                <Shield size={16} />
                {showAdmin ? 'View Dashboard' : 'Admin Console'}
              </button>
            </div>
          </header>

          <div className={`${styles.bentoGrid} ${featuredNotices.length === 0 ? styles.noFeatured : ''}`}>
            {showAdmin ? (
              /* Admin Panel Block spanning full bento grid */
              <div className={styles.bentoAdmin}>
                <AdminPanel onNoticeCreated={loadNotices} />
              </div>
            ) : (
              <>
                {/* 1. Featured Carousel Block */}
                {featuredNotices.length > 0 && (
                  <div className={styles.bentoCarousel}>
                    <NoticeCarousel 
                      notices={featuredNotices} 
                      onViewDetails={(notice) => setActiveNotice(notice)} 
                    />
                  </div>
                )}

                {/* 2. Bento Sidebar Column (Sticky) */}
                <div className={styles.bentoSidebarStickyWrapper}>
                  {/* Controls Card (Search & Filters) */}
                  <div className={styles.bentoSidebarControls}>
                    <div className={styles.searchBar}>
                      <Search size={16} className={styles.searchIcon} />
                      <input
                        type="text"
                        className={styles.searchInput}
                        placeholder="Search events..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div>
                      <p className={styles.filterLabel}>Categories</p>
                      <div className={styles.filterListVertical}>
                        {categories.map((cat) => (
                          <button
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
                      <label className={styles.filterLabel} htmlFor="sort-select">Sort By</label>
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

                  {/* Stats Card */}
                  <div className={styles.bentoSidebarStats}>
                    <h3 className={styles.statsTitle}>Campus Pulse</h3>
                    <div className={styles.statsRow}>
                      <span>Total Bulletins</span>
                      <span className={styles.statsValue}>{notices.length}</span>
                    </div>
                    <div className={styles.statsRow}>
                      <span>Technical Tech</span>
                      <span className={styles.statsValue}>{notices.filter(n => n.category === 'TECHNICAL').length}</span>
                    </div>
                    <div className={styles.statsRow}>
                      <span>Cultural / Arts</span>
                      <span className={styles.statsValue}>{notices.filter(n => n.category === 'CULTURAL').length}</span>
                    </div>
                    <div className={styles.statsRow}>
                      <span>Sports Arena</span>
                      <span className={styles.statsValue}>{notices.filter(n => n.category === 'SPORTS').length}</span>
                    </div>
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '8px', fontWeight: 'bold' }}>
                        <span>SYSTEM INDEX</span>
                        <span>ACTIVE</span>
                      </div>
                      <div style={{ height: '6px', border: '1px solid var(--ink)', background: 'var(--canvas)' }}>
                        <div style={{ width: '100%', height: '100%', background: 'var(--accent)' }}></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Main Event Notice Grid Block */}
                <div className={styles.bentoNotices}>
                  <div className={styles.gridSectionTitle}>
                    <span>Bulletins Feed</span>
                    <span className={styles.gridHeadingCount}>
                      {filteredNotices.length} Active Notice{filteredNotices.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {filteredNotices.length > 0 ? (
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
      
      {/* Detail Modal Overlay */}
      {activeNotice && (
        <NoticeModal 
          notice={activeNotice} 
          onClose={() => setActiveNotice(null)} 
        />
      )}
    </div>
  );
}
