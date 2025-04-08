import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ProductList from '../components/ProductList';
import FilterBar from '../components/FilterBar';
import { getProducts } from '../utils/api';
import './HomePage.css';

const HomePage = () => {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [sortOption, setSortOption] = useState('');
  const [priceFilter, setPriceFilter] = useState({ min: '', max: '' });
  const [viewMode, setViewMode] = useState('grid');
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await getProducts();
        
        // Extract unique categories from products
        const uniqueCategories = [...new Set(
          response.products.map(product => product.category)
        )].filter(Boolean);
        
        setCategories(['All', ...uniqueCategories.sort()]);
        setProducts(response.products);
        
        // Select top-rated products as featured
        const featured = [...response.products]
          .sort((a, b) => (b.rating || 0) - (a.rating || 0))
          .slice(0, 4);
        setFeaturedProducts(featured);
        
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch products:', error);
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);
  
  // Filter and sort products based on selection
  useEffect(() => {
    if (!products.length) return;
    
    let result = [...products];
    
    // Apply category filter
    if (selectedCategory !== 'All') {
      result = result.filter(product => product.category === selectedCategory);
    }
    
    // Apply price filter
    if (priceFilter.min !== '') {
      result = result.filter(product => product.price >= Number(priceFilter.min));
    }
    
    if (priceFilter.max !== '') {
      result = result.filter(product => product.price <= Number(priceFilter.max));
    }
    
    // Apply sorting
    if (sortOption) {
      switch (sortOption) {
        case 'price-asc':
          result.sort((a, b) => a.price - b.price);
          break;
        case 'price-desc':
          result.sort((a, b) => b.price - a.price);
          break;
        case 'rating-desc':
          result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
          break;
        case 'discount-desc':
          result.sort((a, b) => (b.discount || 0) - (a.discount || 0));
          break;
        case 'newest':
          result.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
          break;
        default:
          break;
      }
    }
    
    setFilteredProducts(result);
  }, [products, selectedCategory, sortOption, priceFilter]);
  
  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
  };
  
  const handleSortChange = (sortOption) => {
    setSortOption(sortOption);
  };
  
  const handlePriceFilterChange = (priceRange) => {
    setPriceFilter(priceRange);
  };
  
  const toggleViewMode = () => {
    setViewMode(viewMode === 'grid' ? 'list' : 'grid');
  };
  
  return (
    <div className="home-page">
      <div className="hero-section">
        <div className="hero-content">
          <h1>Welcome to ShopSimulator</h1>
          <p>
            Browse our selection of products and discover the best deals
            for your everyday needs. Quality products at amazing prices.
          </p>
          <div className="hero-buttons">
            <Link to="/simulator" className="cta-button primary-cta">
              Try Simulator
            </Link>
            <a href="#products" className="cta-button secondary-cta">
              Shop Now
            </a>
          </div>
        </div>
      </div>
      
      {featuredProducts.length > 0 && (
        <div className="featured-section">
          <div className="section-header">
            <h2 className="section-title">Featured Products</h2>
            <Link to="/" className="view-all-link">View All</Link>
          </div>
          
          <div className="featured-products">
            {featuredProducts.map(product => (
              <div key={product.id} className="featured-product-item">
                <ProductList.Card product={product} />
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div id="products" className="content-section">
        <div className="section-header">
          <h2 className="section-title">Our Products</h2>
          <div className="view-options">
            <button 
              className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`} 
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
            >
              <span className="view-icon">▣</span>
            </button>
            <button 
              className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              aria-label="List view"
            >
              <span className="view-icon">☰</span>
            </button>
          </div>
        </div>
        
        <div className="products-container">
          <FilterBar 
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            onSortChange={handleSortChange}
            onPriceFilterChange={handlePriceFilterChange}
          />
          
          <div className="products-wrapper">
            {loading ? (
              <div className="loading">
                <div className="loading-spinner"></div>
                <p>Loading products...</p>
              </div>
            ) : (
              <>
                {filteredProducts.length > 0 ? (
                  <div className={`product-list ${viewMode === 'list' ? 'list-view' : ''}`}>
                    {filteredProducts.map(product => (
                      <div key={product.id} className="product-item">
                        <ProductList.Card product={product} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-products">
                    <div className="no-products-icon">🔍</div>
                    <h3>No products found</h3>
                    <p>Try changing your filters or search for something else.</p>
                    <button 
                      className="btn btn-primary" 
                      onClick={() => {
                        setSelectedCategory('All');
                        setSortOption('');
                        setPriceFilter({ min: '', max: '' });
                      }}
                    >
                      Clear Filters
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Custom component to handle single product card rendering
ProductList.Card = ({ product }) => {
  const ProductCard = React.lazy(() => import('../components/ProductCard'));
  
  return (
    <React.Suspense fallback={<div className="loading-card">Loading...</div>}>
      <ProductCard product={product} />
    </React.Suspense>
  );
};

export default HomePage; 