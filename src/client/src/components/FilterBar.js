import React, { useState } from 'react';
import './FilterBar.css';

const FilterBar = ({ categories, selectedCategory, onCategoryChange, onSortChange, onPriceFilterChange }) => {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState('');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  
  const sortOptions = [
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'rating-desc', label: 'Highest Rated' },
    { value: 'discount-desc', label: 'Biggest Discount' },
    { value: 'newest', label: 'Newest First' }
  ];
  
  const handleSortChange = (e) => {
    const value = e.target.value;
    setSortBy(value);
    onSortChange && onSortChange(value);
  };
  
  const handlePriceChange = (e) => {
    const { name, value } = e.target;
    const newRange = { ...priceRange, [name]: value };
    setPriceRange(newRange);
  };
  
  const applyPriceFilter = () => {
    onPriceFilterChange && onPriceFilterChange(priceRange);
  };
  
  const clearFilters = () => {
    setSortBy('');
    setPriceRange({ min: '', max: '' });
    onCategoryChange && onCategoryChange('All');
    onSortChange && onSortChange('');
    onPriceFilterChange && onPriceFilterChange({ min: '', max: '' });
  };
  
  return (
    <div className="filter-bar">
      <div className="filter-bar-header">
        <h2 className="filter-bar-title">Filters</h2>
        <button 
          className="filter-toggle-btn"
          onClick={() => setIsFiltersOpen(!isFiltersOpen)}
          aria-expanded={isFiltersOpen}
          aria-label={isFiltersOpen ? 'Close filters' : 'Open filters'}
        >
          <span className="filter-icon">
            {isFiltersOpen ? '✕' : '⚙️'}
          </span>
          <span className="filter-text">
            {isFiltersOpen ? 'Close' : 'Filter'}
          </span>
        </button>
      </div>
      
      <div className={`filter-panels ${isFiltersOpen ? 'open' : ''}`}>
        <div className="filter-section">
          <h3 className="filter-section-title">Categories</h3>
          <div className="category-list">
            {categories.map(category => (
              <button
                key={category}
                className={`category-item ${selectedCategory === category ? 'active' : ''}`}
                onClick={() => onCategoryChange && onCategoryChange(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
        
        <div className="filter-section">
          <h3 className="filter-section-title">Sort By</h3>
          <select 
            className="sort-select" 
            value={sortBy} 
            onChange={handleSortChange}
            aria-label="Sort products"
          >
            <option value="">Default</option>
            {sortOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        
        <div className="filter-section">
          <h3 className="filter-section-title">Price Range</h3>
          <div className="price-range-inputs">
            <div className="input-group">
              <label htmlFor="min-price">Min</label>
              <input 
                type="number" 
                id="min-price" 
                name="min"
                placeholder="Min"
                value={priceRange.min}
                onChange={handlePriceChange}
                min="0"
              />
            </div>
            <span className="range-separator">-</span>
            <div className="input-group">
              <label htmlFor="max-price">Max</label>
              <input 
                type="number" 
                id="max-price" 
                name="max"
                placeholder="Max"
                value={priceRange.max}
                onChange={handlePriceChange}
                min="0"
              />
            </div>
            <button 
              className="apply-price-btn"
              onClick={applyPriceFilter}
              aria-label="Apply price range filter"
            >
              Apply
            </button>
          </div>
        </div>
        
        <div className="filter-actions">
          <button 
            className="clear-filters-btn"
            onClick={clearFilters}
          >
            Clear All Filters
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterBar; 