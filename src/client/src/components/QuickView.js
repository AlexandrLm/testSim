import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useUserActivity } from '../hooks/useUserActivity';
import './QuickView.css';

const QuickView = ({ product, onClose }) => {
  const modalRef = useRef(null);
  const { addToCart } = useCart();
  const { logActivity } = useUserActivity();
  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  
  // Calculate discounted price if there's a discount
  const discountedPrice = product.discount 
    ? (product.price - (product.price * product.discount / 100)).toFixed(2) 
    : null;
  
  // Get local image path based on product ID
  const getImagePath = () => {
    // If product has a direct image path that exists, use it
    if (product.image && !product.image.includes('http')) {
      return product.image;
    }
    // Otherwise, use a local image based on product ID
    return `/images/products/product-${product.id}.jpg`;
  };
  
  // Handle image error by showing placeholder
  const handleImageError = () => {
    setImageError(true);
  };
  
  const handleAddToCart = () => {
    setIsAddingToCart(true);
    setTimeout(() => {
      for (let i = 0; i < quantity; i++) {
        addToCart(product);
      }
      logActivity('quickview_add', product, { quantity });
      setIsAddingToCart(false);
    }, 300);
  };
  
  const handleQuantityChange = (e) => {
    const value = parseInt(e.target.value);
    if (value > 0 && value <= product.stock) {
      setQuantity(value);
    }
  };
  
  const incrementQuantity = () => {
    if (quantity < product.stock) {
      setQuantity(quantity + 1);
    }
  };
  
  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };
  
  // Close modal when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        onClose();
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    // Prevent scrolling on the body when modal is open
    document.body.style.overflow = 'hidden';
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'auto';
    };
  }, [onClose]);
  
  // Log activity when quickview is opened
  useEffect(() => {
    logActivity('quickview', product);
  }, [product, logActivity]);
  
  return (
    <div className="quick-view-overlay">
      <div className="quick-view-modal" ref={modalRef}>
        <button className="close-button" onClick={onClose}>✕</button>
        
        <div className="quick-view-content">
          <div className="quick-view-image-container">
            <img 
              src={imageError ? '/images/products/placeholder.jpg' : getImagePath()} 
              alt={product.name} 
              className="quick-view-image" 
              onError={handleImageError}
              style={{ objectFit: 'fill', width: '100%', height: '100%' }}
            />
            {product.discount > 0 && (
              <span className="quick-view-discount-badge">-{product.discount}%</span>
            )}
          </div>
          
          <div className="quick-view-details">
            <div className="quick-view-category">{product.category}</div>
            <h2 className="quick-view-title">{product.name}</h2>
            <div className="quick-view-brand">{product.brand}</div>
            
            <div className="quick-view-price">
              {discountedPrice ? (
                <>
                  <span className="original-price">${product.price}</span>
                  <span className="discounted-price">${discountedPrice}</span>
                </>
              ) : (
                <span className="regular-price">${product.price}</span>
              )}
            </div>
            
            {product.rating && (
              <div className="quick-view-rating">
                <div className="stars-container">
                  <div 
                    className="stars-fill" 
                    style={{ width: `${(product.rating / 5) * 100}%` }}
                  >
                    ★★★★★
                  </div>
                  <div className="stars-background">☆☆☆☆☆</div>
                </div>
                <span className="rating-count">({product.reviews_count} reviews)</span>
              </div>
            )}
            
            <div className="quick-view-description">
              {product.description.substring(0, 150)}...
            </div>
            
            <div className="product-meta">
              <div className="meta-item">
                <span className="meta-label">Color:</span>
                <span className="meta-value">
                  <span className="color-dot" style={{ backgroundColor: product.color.toLowerCase() }}></span>
                  {product.color}
                </span>
              </div>
              <div className="meta-item">
                <span className="meta-label">In Stock:</span>
                <span className="meta-value stock-value">
                  {product.stock > 0 ? `${product.stock} units` : 'Out of stock'}
                </span>
              </div>
            </div>
            
            <div className="quantity-selector">
              <span className="quantity-label">Quantity:</span>
              <div className="quantity-controls">
                <button 
                  className="quantity-btn" 
                  onClick={decrementQuantity}
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max={product.stock}
                  value={quantity}
                  onChange={handleQuantityChange}
                  className="quantity-input"
                />
                <button 
                  className="quantity-btn" 
                  onClick={incrementQuantity}
                  disabled={quantity >= product.stock}
                >
                  +
                </button>
              </div>
            </div>
            
            <div className="quick-view-actions">
              <button 
                className={`add-to-cart-btn ${isAddingToCart ? 'adding' : ''}`}
                onClick={handleAddToCart}
                disabled={isAddingToCart || product.stock <= 0}
              >
                {isAddingToCart ? (
                  <span className="btn-adding">
                    <span className="adding-dot"></span>
                    <span className="adding-dot"></span>
                    <span className="adding-dot"></span>
                  </span>
                ) : (
                  product.stock > 0 ? 'Add to Cart' : 'Out of Stock'
                )}
              </button>
              
              <Link 
                to={`/product/${product.id}`} 
                className="view-details-btn"
                onClick={() => logActivity('details', product)}
              >
                View Full Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickView; 