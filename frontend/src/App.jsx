import React, { useState, useEffect } from 'react';
import { 
  Search, MapPin, Star, Phone, Globe, Mail, Plus, 
  ArrowLeft, Clock, ChevronRight, Sparkles, ThumbsUp, 
  CheckCircle2, AlertCircle, Compass, ShieldAlert
} from 'lucide-react';
import './App.css';
import heroImage from './assets/hero.png';

const API_BASE = 'http://localhost:5000/api';

function App() {
  // Views: 'home' | 'directory' | 'detail' | 'submit'
  const [view, setView] = useState('home');
  const [selectedBusinessId, setSelectedBusinessId] = useState(null);
  
  // Data State
  const [businesses, setBusinesses] = useState([]);
  const [featuredBusinesses, setFeaturedBusinesses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentBusiness, setCurrentBusiness] = useState(null);
  const [loading, setLoading] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filterRating, setFilterRating] = useState(0);
  const [filterPrice, setFilterPrice] = useState({ '$': false, '$$': false, '$$$': false });
  const [sortBy, setSortBy] = useState('rating');

  // Detail View Tab: 'overview' | 'reviews' | 'hours'
  const [detailTab, setDetailTab] = useState('overview');

  // Toast Notification State
  const [toast, setToast] = useState(null);

  // Wizard State (Submit Business)
  const [wizardStep, setWizardStep] = useState(1);
  const [newBusiness, setNewBusiness] = useState({
    name: '',
    category: '',
    description: '',
    address: '',
    phone: '',
    website: '',
    email: '',
    image: '',
    priceLevel: '$$',
    hours: {
      Monday: '09:00 AM - 05:00 PM',
      Tuesday: '09:00 AM - 05:00 PM',
      Wednesday: '09:00 AM - 05:00 PM',
      Thursday: '09:00 AM - 05:00 PM',
      Friday: '09:00 AM - 05:00 PM',
      Saturday: 'Closed',
      Sunday: 'Closed'
    }
  });

  // Review Form State
  const [reviewForm, setReviewForm] = useState({
    author: '',
    rating: 5,
    title: '',
    comment: ''
  });

  // Show toast notification helper
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Fetch initial data (Categories & Featured on load)
  useEffect(() => {
    fetchCategories();
    fetchFeatured();
  }, []);

  // Sync business details when selected ID changes
  useEffect(() => {
    if (selectedBusinessId) {
      fetchBusinessDetail(selectedBusinessId);
    }
  }, [selectedBusinessId]);

  // Fetch businesses when filters change in Directory View
  useEffect(() => {
    if (view === 'directory') {
      fetchFilteredBusinesses();
    }
  }, [view, searchQuery, selectedCategory, filterRating, filterPrice, sortBy]);

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE}/categories`);
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchFeatured = async () => {
    try {
      const res = await fetch(`${API_BASE}/businesses?sort=rating`);
      if (res.ok) {
        const data = await res.json();
        setFeaturedBusinesses(data.filter(b => b.featured).slice(0, 3));
      }
    } catch (err) {
      console.error('Error fetching featured businesses:', err);
    }
  };

  const fetchFilteredBusinesses = async () => {
    setLoading(true);
    try {
      // Build query params
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (selectedCategory && selectedCategory !== 'All') params.append('category', selectedCategory);
      if (filterRating > 0) params.append('rating', filterRating);
      if (sortBy) params.append('sort', sortBy);
      
      // Get all active price levels
      const activePrices = Object.keys(filterPrice).filter(k => filterPrice[k]);
      
      let url = `${API_BASE}/businesses?${params.toString()}`;
      const res = await fetch(url);
      if (res.ok) {
        let data = await res.json();
        
        // Filter by price client side if selected
        if (activePrices.length > 0) {
          data = data.filter(b => activePrices.includes(b.priceLevel));
        }
        
        setBusinesses(data);
      } else {
        showToast('Failed to fetch businesses', 'error');
      }
    } catch (err) {
      console.error('Error fetching directory:', err);
      showToast('Network error, check backend server', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchBusinessDetail = async (id) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/businesses/${id}`);
      if (res.ok) {
        const data = await res.json();
        setCurrentBusiness(data);
        setDetailTab('overview');
      } else {
        showToast('Business not found', 'error');
        setView('directory');
      }
    } catch (err) {
      console.error('Error fetching details:', err);
      showToast('Error loading details', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setView('directory');
  };

  const handleCategorySelect = (categoryName) => {
    setSelectedCategory(categoryName);
    setView('directory');
  };

  // Submit Business API
  const handleCreateBusiness = async () => {
    try {
      const res = await fetch(`${API_BASE}/businesses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBusiness)
      });
      if (res.ok) {
        showToast('Business registered successfully!');
        const created = await res.json();
        fetchCategories(); // Refresh counts
        fetchFeatured();
        setSelectedBusinessId(created.id);
        setView('detail');
        // Reset state
        setWizardStep(1);
        setNewBusiness({
          name: '',
          category: '',
          description: '',
          address: '',
          phone: '',
          website: '',
          email: '',
          image: '',
          priceLevel: '$$',
          hours: {
            Monday: '09:00 AM - 05:00 PM',
            Tuesday: '09:00 AM - 05:00 PM',
            Wednesday: '09:00 AM - 05:00 PM',
            Thursday: '09:00 AM - 05:00 PM',
            Friday: '09:00 AM - 05:00 PM',
            Saturday: 'Closed',
            Sunday: 'Closed'
          }
        });
      } else {
        const err = await res.json();
        showToast(err.message || 'Validation error', 'error');
      }
    } catch (err) {
      console.error('Error creating business:', err);
      showToast('Failed to submit business listing', 'error');
    }
  };

  // Submit Review API
  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.author.trim()) {
      showToast('Name is required', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/businesses/${selectedBusinessId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewForm)
      });
      if (res.ok) {
        showToast('Review submitted! Thank you.');
        setReviewForm({ author: '', rating: 5, title: '', comment: '' });
        fetchBusinessDetail(selectedBusinessId); // Refresh details
      } else {
        const err = await res.json();
        showToast(err.message || 'Failed to submit review', 'error');
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      showToast('Network error, please try again', 'error');
    }
  };

  // Star Rating renderer
  const renderStars = (rating) => {
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.3 && rating % 1 <= 0.7;
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(<Star key={i} size={16} fill="currentColor" />);
      } else if (i === fullStars + 1 && hasHalf) {
        stars.push(
          <div key={i} style={{ position: 'relative', display: 'inline-block' }}>
            <Star size={16} color="var(--text-muted)" />
            <div style={{ position: 'absolute', top: 0, left: 0, width: '50%', overflow: 'hidden', color: 'var(--color-warning)' }}>
              <Star size={16} fill="currentColor" />
            </div>
          </div>
        );
      } else {
        stars.push(<Star key={i} size={16} color="var(--text-muted)" />);
      }
    }
    return <div className="stars">{stars}</div>;
  };

  // Helpers for Wizard Hours
  const handleHoursChange = (day, field, val) => {
    setNewBusiness(prev => {
      const updated = { ...prev.hours };
      const currentVal = updated[day];
      let openTime = '09:00 AM';
      let closeTime = '05:00 PM';

      if (currentVal !== 'Closed') {
        const parts = currentVal.split(' - ');
        if (parts.length === 2) {
          openTime = parts[0];
          closeTime = parts[1];
        }
      }

      if (field === 'closed') {
        updated[day] = val ? 'Closed' : `${openTime} - ${closeTime}`;
      } else if (field === 'open') {
        updated[day] = `${val} - ${closeTime}`;
      } else if (field === 'close') {
        updated[day] = `${openTime} - ${val}`;
      }

      return { ...prev, hours: updated };
    });
  };

  return (
    <div className="app-layout">
      {/* Toast Notification */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header / Navbar */}
      <header className="header glass">
        <div className="container header-container">
          <div className="logo" onClick={() => { setView('home'); setSelectedCategory('All'); }}>
            <Compass className="logo-icon" />
            <span>LocalFind</span>
          </div>
          <nav className="nav-links">
            <span className={`nav-link ${view === 'home' ? 'active' : ''}`} onClick={() => setView('home')}>Home</span>
            <span className={`nav-link ${view === 'directory' ? 'active' : ''}`} onClick={() => { setView('directory'); setSearchQuery(''); }}>Explore Directory</span>
            <button className="btn btn-primary" onClick={() => setView('submit')}>
              <Plus size={16} />
              <span>Add Listing</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Primary Content Router */}
      <main className="main-content">
        
        {/* VIEW 1: HOME */}
        {view === 'home' && (
          <div className="home-view">
            <section className="hero">
              <div className="hero-glow"></div>
              <div className="container hero-split-container">
                <div className="hero-content-left">
                  <h1>Discover the Soul of Your City</h1>
                  <p>Explore, rate, and connect with outstanding local shops, gourmet bistros, relaxing spas, and state-of-the-art wellness centers in your neighborhood.</p>
                  
                  {/* Search Bar */}
                  <form className="search-container glass" onSubmit={handleSearchSubmit} style={{ width: '100%', margin: '0 0 32px 0' }}>
                    <div className="search-input-wrapper">
                      <Search className="search-icon" />
                      <input 
                        type="text" 
                        className="search-input" 
                        placeholder="What are you looking for? (e.g., Green Bistro, Yoga, Cafe)" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-teal">Find Directory</button>
                  </form>

                  {/* Categories Pills */}
                  <div className="categories-quick" style={{ justifyContent: 'flex-start', margin: 0 }}>
                    {categories.map((cat) => (
                      <div 
                        key={cat.name} 
                        className={`category-chip ${selectedCategory === cat.name ? 'active' : ''}`}
                        onClick={() => handleCategorySelect(cat.name)}
                      >
                        <span>{cat.name}</span>
                        <span className="category-count">{cat.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="hero-graphic-right">
                  <div className="hero-image-glow-border">
                    <img src={heroImage} alt="Local Directory Concept Graphic" className="hero-img-element" />
                  </div>
                </div>
              </div>
            </section>

            {/* Featured Section */}
            <section style={{ padding: '60px 0 100px 0' }}>
              <div className="container">
                <div className="section-title-row">
                  <div>
                    <span style={{ color: 'var(--color-secondary)', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Editor's Choices</span>
                    <h2 className="section-title">Featured Local Listings</h2>
                  </div>
                  <span className="view-all" onClick={() => { setSelectedCategory('All'); setView('directory'); }}>
                    Explore All Listings <ChevronRight size={16} />
                  </span>
                </div>

                <div className="business-grid">
                  {featuredBusinesses.length > 0 ? (
                    featuredBusinesses.map((b) => (
                      <div key={b.id} className="glass-card business-card">
                        <div className="card-image-wrapper">
                          <img className="card-image" src={b.image} alt={b.name} />
                          <span className="featured-badge">Featured</span>
                          <span className="price-badge">{b.priceLevel}</span>
                        </div>
                        <div className="card-content">
                          <span className="card-category">{b.category}</span>
                          <h3 className="card-title">{b.name}</h3>
                          
                          <div className="rating-row">
                            {renderStars(b.rating)}
                            <span className="rating-value">{b.rating}</span>
                            <span className="review-count">({b.reviews ? b.reviews.length : 0} reviews)</span>
                          </div>

                          <p className="card-description">{b.description}</p>
                          
                          <div className="card-footer">
                            <div className="card-location">
                              <MapPin size={14} color="var(--color-secondary)" />
                              <span>{b.address.split(',')[0]}</span>
                            </div>
                            <span className="card-link" style={{ cursor: 'pointer' }} onClick={() => { setSelectedBusinessId(b.id); setView('detail'); }}>
                              View Details
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ textAlign: 'center', gridColumn: '1 / -1', padding: '40px', color: 'var(--text-secondary)' }}>
                      No featured businesses found. Make sure backend node server is running on port 5000.
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: DIRECTORY */}
        {view === 'directory' && (
          <div className="container">
            <div className="directory-layout">
              {/* Sidebar Filters */}
              <aside className="filters-sidebar glass">
                <div className="filter-section">
                  <h4 className="filter-title">Categories</h4>
                  <div className="filter-list">
                    {categories.map(cat => (
                      <label key={cat.name} className="filter-label">
                        <input 
                          type="checkbox" 
                          className="filter-checkbox"
                          checked={selectedCategory === cat.name}
                          onChange={() => setSelectedCategory(cat.name)}
                        />
                        <span>{cat.name}</span>
                        <span className="category-count" style={{ marginLeft: 'auto' }}>{cat.count}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="filter-section">
                  <h4 className="filter-title">Minimum Rating</h4>
                  <div className="filter-list" style={{ gap: '14px' }}>
                    {[4.5, 4.0, 3.5, 0].map(rating => (
                      <label key={rating} className="filter-label">
                        <input 
                          type="checkbox" 
                          className="filter-checkbox"
                          checked={filterRating === rating}
                          onChange={() => setFilterRating(rating)}
                        />
                        <span>{rating === 0 ? 'Any Rating' : `${rating}+ Stars`}</span>
                        {rating > 0 && <span style={{ color: 'var(--color-warning)', display: 'flex', gap: '2px' }}><Star size={14} fill="currentColor" /></span>}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="filter-section">
                  <h4 className="filter-title">Pricing Level</h4>
                  <div className="filter-list">
                    {['$', '$$', '$$$'].map(level => (
                      <label key={level} className="filter-label">
                        <input 
                          type="checkbox" 
                          className="filter-checkbox"
                          checked={filterPrice[level]}
                          onChange={(e) => setFilterPrice(prev => ({ ...prev, [level]: e.target.checked }))}
                        />
                        <span>{level === '$' ? 'Budget ($)' : level === '$$' ? 'Moderate ($$)' : 'Upscale ($$$)'}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button 
                  className="btn btn-secondary" 
                  style={{ width: '100%', marginTop: '10px' }}
                  onClick={() => {
                    setSelectedCategory('All');
                    setFilterRating(0);
                    setFilterPrice({ '$': false, '$$': false, '$$$': false });
                    setSearchQuery('');
                  }}
                >
                  Reset All Filters
                </button>
              </aside>

              {/* Main Listings Results */}
              <div className="directory-results">
                <div className="results-header">
                  <h2 className="results-count">
                    Found <span>{businesses.length}</span> Business Listings
                  </h2>
                  <div className="results-sorting">
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Sort By:</span>
                    <select 
                      className="sort-select" 
                      value={sortBy} 
                      onChange={(e) => setSortBy(e.target.value)}
                    >
                      <option value="rating">Highest Rated</option>
                      <option value="reviews">Most Reviewed</option>
                      <option value="name">Alphabetical (A-Z)</option>
                    </select>
                  </div>
                </div>

                {loading ? (
                  <div className="loader-container">
                    <div className="spinner"></div>
                    <p style={{ color: 'var(--text-secondary)' }}>Filtering directory...</p>
                  </div>
                ) : businesses.length > 0 ? (
                  <div className="business-grid">
                    {businesses.map((b) => (
                      <div key={b.id} className="glass-card business-card">
                        <div className="card-image-wrapper">
                          <img className="card-image" src={b.image} alt={b.name} />
                          {b.featured && <span className="featured-badge">Featured</span>}
                          <span className="price-badge">{b.priceLevel}</span>
                        </div>
                        <div className="card-content">
                          <span className="card-category">{b.category}</span>
                          <h3 className="card-title">{b.name}</h3>
                          
                          <div className="rating-row">
                            {renderStars(b.rating)}
                            <span className="rating-value">{b.rating}</span>
                            <span className="review-count">({b.reviews ? b.reviews.length : 0} reviews)</span>
                          </div>

                          <p className="card-description">{b.description}</p>
                          
                          <div className="card-footer">
                            <div className="card-location">
                              <MapPin size={14} color="var(--color-secondary)" />
                              <span>{b.address}</span>
                            </div>
                            <span className="card-link" style={{ cursor: 'pointer' }} onClick={() => { setSelectedBusinessId(b.id); setView('detail'); }}>
                              View Details
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state glass">
                    <ShieldAlert className="empty-state-icon" />
                    <h3>No listings match your search</h3>
                    <p>Try refining your filters or search keywords to locate businesses in the directory.</p>
                    <button 
                      className="btn btn-primary" 
                      style={{ marginTop: '20px' }}
                      onClick={() => {
                        setSelectedCategory('All');
                        setFilterRating(0);
                        setFilterPrice({ '$': false, '$$': false, '$$$': false });
                        setSearchQuery('');
                      }}
                    >
                      Clear Search & Filters
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: BUSINESS DETAILS */}
        {view === 'detail' && currentBusiness && (
          <div className="container detail-layout">
            <span className="detail-back" onClick={() => setView('directory')}>
              <ArrowLeft size={16} /> Back to Directory
            </span>

            {/* Hero Cover */}
            <div className="detail-hero">
              <img className="detail-hero-img" src={currentBusiness.image} alt={currentBusiness.name} />
              <div className="detail-hero-overlay">
                <div className="detail-hero-left">
                  <span className="detail-category">{currentBusiness.category}</span>
                  <h1 className="detail-title">{currentBusiness.name}</h1>
                  <div className="detail-hero-meta">
                    <div className="rating-row" style={{ margin: 0 }}>
                      {renderStars(currentBusiness.rating)}
                      <span className="rating-value" style={{ color: 'white' }}>{currentBusiness.rating}</span>
                      <span className="review-count" style={{ color: 'rgba(255,255,255,0.7)' }}>({currentBusiness.reviews ? currentBusiness.reviews.length : 0} reviews)</span>
                    </div>
                    <span style={{ color: 'rgba(255,255,255,0.4)' }}>|</span>
                    <span style={{ color: 'var(--color-secondary)', fontWeight: 700 }}>{currentBusiness.priceLevel} Pricing</span>
                  </div>
                </div>
                {currentBusiness.featured && <span className="featured-badge" style={{ position: 'static' }}>Editor's Choice</span>}
              </div>
            </div>

            {/* Content Split Grid */}
            <div className="detail-grid">
              
              {/* Left Column (Main Card with Tabs) */}
              <div className="detail-main">
                <div className="detail-main-card glass">
                  <div className="detail-tabs-header">
                    <span 
                      className={`detail-tab ${detailTab === 'overview' ? 'active' : ''}`}
                      onClick={() => setDetailTab('overview')}
                    >
                      Overview
                    </span>
                    <span 
                      className={`detail-tab ${detailTab === 'reviews' ? 'active' : ''}`}
                      onClick={() => setDetailTab('reviews')}
                    >
                      Reviews ({currentBusiness.reviews ? currentBusiness.reviews.length : 0})
                    </span>
                    <span 
                      className={`detail-tab ${detailTab === 'hours' ? 'active' : ''}`}
                      onClick={() => setDetailTab('hours')}
                    >
                      Hours of Operation
                    </span>
                  </div>

                  {/* Tab Contents */}
                  {detailTab === 'overview' && (
                    <div className="detail-description">
                      <h3 style={{ marginBottom: '16px' }}>About the Business</h3>
                      <p>{currentBusiness.description}</p>
                    </div>
                  )}

                  {detailTab === 'hours' && (
                    <div className="detail-hours">
                      <h3 style={{ marginBottom: '20px' }}>Weekly Hours</h3>
                      <div className="hours-list">
                        {Object.entries(currentBusiness.hours || {}).map(([day, val]) => {
                          const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
                          const isToday = day.toLowerCase() === today.toLowerCase();
                          return (
                            <div key={day} className={`hours-row ${isToday ? 'current-day' : ''}`}>
                              <span>{day}</span>
                              <span>{val}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {detailTab === 'reviews' && (
                    <div className="detail-reviews">
                      <h3 style={{ marginBottom: '24px' }}>Customer Feedback</h3>
                      
                      <div className="reviews-container">
                        {currentBusiness.reviews && currentBusiness.reviews.length > 0 ? (
                          currentBusiness.reviews.map((rev) => (
                            <div key={rev.id} className="review-item">
                              <div className="review-header">
                                <div>
                                  <div className="review-author">{rev.author}</div>
                                  <div style={{ display: 'flex', marginTop: '4px' }}>{renderStars(rev.rating)}</div>
                                </div>
                                <span className="review-date">{rev.date}</span>
                              </div>
                              {rev.title && <div className="review-title">"{rev.title}"</div>}
                              <p className="review-comment">{rev.comment}</p>
                            </div>
                          ))
                        ) : (
                          <p style={{ color: 'var(--text-secondary)' }}>No reviews yet. Be the first to share your experience!</p>
                        )}
                      </div>

                      {/* Add Review Form */}
                      <div className="add-review-section">
                        <h4 className="add-review-title">Share Your Experience</h4>
                        <form onSubmit={handleAddReview}>
                          <div className="form-grid">
                            <div className="form-group">
                              <label className="form-label">Your Name</label>
                              <input 
                                type="text" 
                                className="form-input" 
                                placeholder="E.g. Jane Doe"
                                value={reviewForm.author}
                                onChange={(e) => setReviewForm(prev => ({ ...prev, author: e.target.value }))}
                                required
                              />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Review Title</label>
                              <input 
                                type="text" 
                                className="form-input" 
                                placeholder="Summarize your review"
                                value={reviewForm.title}
                                onChange={(e) => setReviewForm(prev => ({ ...prev, title: e.target.value }))}
                              />
                            </div>
                            <div className="form-group full-width">
                              <label className="form-label">Rating</label>
                              <div className="rating-select-container">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star 
                                    key={star} 
                                    className={`star-interactive ${reviewForm.rating >= star ? 'selected' : ''}`}
                                    onClick={() => setReviewForm(prev => ({ ...prev, rating: star }))}
                                    fill={reviewForm.rating >= star ? 'currentColor' : 'none'}
                                  />
                                ))}
                              </div>
                            </div>
                            <div className="form-group full-width">
                              <label className="form-label">Comment</label>
                              <textarea 
                                rows="4" 
                                className="form-input" 
                                placeholder="Describe what you liked or disliked..."
                                value={reviewForm.comment}
                                onChange={(e) => setReviewForm(prev => ({ ...prev, comment: e.target.value }))}
                                style={{ resize: 'vertical' }}
                              ></textarea>
                            </div>
                          </div>
                          <button type="submit" className="btn btn-primary">Submit Review</button>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column (Sidebar Contact & Location) */}
              <div className="detail-sidebar">
                {/* Contact Card */}
                <div className="info-card glass">
                  <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>Contact Details</h3>
                  
                  <div className="info-item">
                    <MapPin className="info-icon" />
                    <div>
                      <div className="info-label">Address</div>
                      <div className="info-value">{currentBusiness.address}</div>
                    </div>
                  </div>

                  {currentBusiness.phone && (
                    <div className="info-item">
                      <Phone className="info-icon" />
                      <div>
                        <div className="info-label">Phone Number</div>
                        <a href={`tel:${currentBusiness.phone}`} className="info-value info-value-link">{currentBusiness.phone}</a>
                      </div>
                    </div>
                  )}

                  {currentBusiness.email && (
                    <div className="info-item">
                      <Mail className="info-icon" />
                      <div>
                        <div className="info-label">Email Address</div>
                        <a href={`mailto:${currentBusiness.email}`} className="info-value info-value-link">{currentBusiness.email}</a>
                      </div>
                    </div>
                  )}

                  {currentBusiness.website && (
                    <div className="info-item">
                      <Globe className="info-icon" />
                      <div>
                        <div className="info-label">Website</div>
                        <a href={currentBusiness.website} target="_blank" rel="noopener noreferrer" className="info-value info-value-link">{currentBusiness.website.replace('https://', '')}</a>
                      </div>
                    </div>
                  )}
                </div>

                {/* Simulated Google Map */}
                <div className="map-card">
                  <div 
                    className="mock-map" 
                    style={{ backgroundImage: `url('https://api.mapbox.com/styles/v1/mapbox/dark-v10/static/pin-s-l+6366f1(${currentBusiness.coordinates ? currentBusiness.coordinates.lng : -74.006},${currentBusiness.coordinates ? currentBusiness.coordinates.lat : 40.7128})/${currentBusiness.coordinates ? currentBusiness.coordinates.lng : -74.006},${currentBusiness.coordinates ? currentBusiness.coordinates.lat : 40.7128},13,0/360x220?access_token=mock')`, backgroundColor: '#1e293b' }}
                  >
                    {/* Fallback lines representing road networks */}
                    <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style={{ position: 'absolute', top: 0, left: 0, opacity: 0.15 }}>
                      <line x1="0" y1="50" x2="360" y2="50" stroke="white" strokeWidth="2" />
                      <line x1="0" y1="120" x2="360" y2="120" stroke="white" strokeWidth="4" />
                      <line x1="100" y1="0" x2="100" y2="220" stroke="white" strokeWidth="2" />
                      <line x1="220" y1="0" x2="220" y2="220" stroke="white" strokeWidth="3" />
                      <circle cx="180" cy="110" r="40" fill="none" stroke="white" strokeWidth="1" strokeDasharray="5,5" />
                    </svg>
                  </div>
                  <div className="map-marker-pin">
                    <MapPin size={20} fill="currentColor" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 4: WIZARD BUSINESS REGISTRATION */}
        {view === 'submit' && (
          <div className="container">
            <div className="wizard-container glass">
              <h2 className="wizard-title">Register Your Business</h2>
              <p className="wizard-subtitle">List your business on LocalFind and reach out to thousands of customers looking for your services.</p>

              {/* Steps Progress */}
              <div className="wizard-steps">
                {[
                  { num: 1, label: 'Profile' },
                  { num: 2, label: 'Contact' },
                  { num: 3, label: 'Hours' },
                  { num: 4, label: 'Confirm' }
                ].map((step) => (
                  <div 
                    key={step.num}
                    className={`step-indicator ${wizardStep === step.num ? 'active' : wizardStep > step.num ? 'completed' : ''}`}
                    onClick={() => {
                      if (step.num < wizardStep) setWizardStep(step.num);
                    }}
                  >
                    <div className="step-num">{step.num}</div>
                    <span className="step-text">{step.label}</span>
                  </div>
                ))}
              </div>

              {/* STEP 1: Basic Profile */}
              {wizardStep === 1 && (
                <div className="wizard-step-content">
                  <h3 style={{ marginBottom: '24px' }}>Business Profile</h3>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Business Name *</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="E.g. Java Jive Coffee"
                        value={newBusiness.name}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category *</label>
                      <select 
                        className="form-input"
                        value={newBusiness.category}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, category: e.target.value }))}
                        required
                      >
                        <option value="">-- Choose Category --</option>
                        <option value="Restaurants">Restaurants & Diners</option>
                        <option value="Beauty & Spa">Beauty & Spa</option>
                        <option value="Health & Fitness">Health & Fitness</option>
                        <option value="Retail & Services">Retail & Tech Services</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Price Level</label>
                      <select 
                        className="form-input"
                        value={newBusiness.priceLevel}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, priceLevel: e.target.value }))}
                      >
                        <option value="$">Budget ($)</option>
                        <option value="$$">Moderate ($$)</option>
                        <option value="$$$">Premium ($$$)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Business Cover Image URL</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="Paste image URL (Unsplash, etc.)"
                        value={newBusiness.image}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, image: e.target.value }))}
                      />
                    </div>
                    <div className="form-group full-width">
                      <label className="form-label">Description / Bio</label>
                      <textarea 
                        rows="4" 
                        className="form-input" 
                        placeholder="Explain what your business does and why customers should choose you..."
                        value={newBusiness.description}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, description: e.target.value }))}
                      ></textarea>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Contact Info */}
              {wizardStep === 2 && (
                <div className="wizard-step-content">
                  <h3 style={{ marginBottom: '24px' }}>Location & Contact</h3>
                  <div className="form-grid">
                    <div className="form-group full-width">
                      <label className="form-label">Street Address *</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="E.g. 505 Broadway St, Ste 101, New York"
                        value={newBusiness.address}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, address: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="E.g. (555) 019-2834"
                        value={newBusiness.phone}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, phone: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email Address</label>
                      <input 
                        type="email" 
                        className="form-input" 
                        placeholder="E.g. contact@business.com"
                        value={newBusiness.email}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, email: e.target.value }))}
                      />
                    </div>
                    <div className="form-group full-width">
                      <label className="form-label">Website URL</label>
                      <input 
                        type="url" 
                        className="form-input" 
                        placeholder="E.g. https://mybusiness.com"
                        value={newBusiness.website}
                        onChange={(e) => setNewBusiness(prev => ({ ...prev, website: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Hours of Operation */}
              {wizardStep === 3 && (
                <div className="wizard-step-content">
                  <h3 style={{ marginBottom: '24px' }}>Operating Hours</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '0.9rem' }}>Configure the opening and closing hours for each day of the week.</p>
                  
                  <div className="hours-form-grid">
                    {Object.keys(newBusiness.hours).map((day) => {
                      const isClosed = newBusiness.hours[day] === 'Closed';
                      let openTime = '09:00 AM';
                      let closeTime = '05:00 PM';
                      
                      if (!isClosed) {
                        const parts = newBusiness.hours[day].split(' - ');
                        if (parts.length === 2) {
                          openTime = parts[0];
                          closeTime = parts[1];
                        }
                      }
                      
                      return (
                        <div key={day} className="hours-form-row">
                          <span className="hours-day-label">{day}</span>
                          <div className="hours-input-group">
                            <label className="filter-label" style={{ fontSize: '0.8rem' }}>
                              <input 
                                type="checkbox" 
                                className="filter-checkbox"
                                checked={isClosed}
                                onChange={(e) => handleHoursChange(day, 'closed', e.target.checked)}
                              />
                              <span>Closed</span>
                            </label>
                            
                            {!isClosed && (
                              <>
                                <input 
                                  type="text" 
                                  className="hours-time-input" 
                                  value={openTime}
                                  onChange={(e) => handleHoursChange(day, 'open', e.target.value)}
                                  placeholder="09:00 AM"
                                />
                                <span style={{ fontSize: '0.8rem' }}>to</span>
                                <input 
                                  type="text" 
                                  className="hours-time-input" 
                                  value={closeTime}
                                  onChange={(e) => handleHoursChange(day, 'close', e.target.value)}
                                  placeholder="05:00 PM"
                                />
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 4: Confirmation */}
              {wizardStep === 4 && (
                <div className="wizard-step-content">
                  <h3 style={{ marginBottom: '16px' }}>Review and Publish</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '0.9rem' }}>Please verify that your business information is correct before submitting.</p>
                  
                  <div className="glass" style={{ padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Business Name</span>
                      <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{newBusiness.name || '<Not Provided>'}</div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Category & Pricing</span>
                      <div>{newBusiness.category || '<Not Provided>'} | {newBusiness.priceLevel}</div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Location</span>
                      <div>{newBusiness.address || '<Not Provided>'}</div>
                    </div>
                    {newBusiness.phone && (
                      <div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Phone</span>
                        <div>{newBusiness.phone}</div>
                      </div>
                    )}
                    {newBusiness.website && (
                      <div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Website</span>
                        <div>{newBusiness.website}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Wizard Footer Nav */}
              <div className="wizard-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  disabled={wizardStep === 1}
                  onClick={() => setWizardStep(prev => prev - 1)}
                  style={{ opacity: wizardStep === 1 ? 0.3 : 1, cursor: wizardStep === 1 ? 'not-allowed' : 'pointer' }}
                >
                  Back
                </button>

                {wizardStep < 4 ? (
                  <button 
                    type="button" 
                    className="btn btn-primary"
                    onClick={() => {
                      if (wizardStep === 1 && (!newBusiness.name || !newBusiness.category)) {
                        showToast('Please enter name and category', 'error');
                        return;
                      }
                      if (wizardStep === 2 && !newBusiness.address) {
                        showToast('Address is required', 'error');
                        return;
                      }
                      setWizardStep(prev => prev + 1);
                    }}
                  >
                    Next Step
                  </button>
                ) : (
                  <button 
                    type="button" 
                    className="btn btn-teal"
                    onClick={handleCreateBusiness}
                  >
                    Submit Listing <Sparkles size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <p>© 2026 LocalFind Inc. All rights reserved. Crafted with React and Node.js.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
