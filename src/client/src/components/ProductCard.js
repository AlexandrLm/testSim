import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useUserActivity } from '../hooks/useUserActivity';
import QuickView from './QuickView';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { logActivity } = useUserActivity();
  const [imageError, setImageError] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [showQuickView, setShowQuickView] = useState(false);
  
  const handleAddToCart = (e) => {
    e.preventDefault(); // Prevent navigation if clicked inside Link
    e.stopPropagation(); // Prevent event bubbling
    
    setIsAddingToCart(true);
    setTimeout(() => {
      addToCart(product);
      logActivity('add', product);
      setIsAddingToCart(false);
    }, 300);
  };
  
  // Calculate discount price if there's a discount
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

  // Determine if product is new (created in the last 7 days)
  const isNewProduct = () => {
    if (!product.created_at) return false;
    const productDate = new Date(product.created_at);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return productDate > sevenDaysAgo;
  };

  // Determine if product is popular (high rating and reviews)
  const isPopular = () => {
    return product.rating > 4.5 && product.reviews_count > 300;
  };
  
  // Determine if product is almost sold out
  const isLowStock = () => {
    return product.stock > 0 && product.stock < 15;
  };
  
  const openQuickView = (e) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation(); // Prevent event bubbling
    setShowQuickView(true);
  };
  
  return (
    <>
      <div className="product-card">
        <Link 
          to={`/product/${product.id}`} 
          className="product-link"
          onClick={() => logActivity('view', product)}
        >
          <div className="product-image-container">
            <img 
              src={imageError ? '/images/products/placeholder.jpg' : getImagePath()} 
              alt={product.name} 
              className="product-image" 
              onError={handleImageError}
              style={{ objectFit: 'fill', width: '100%', height: '100%' }}
            />
            {product.discount > 0 && (
              <span className="discount-badge">-{product.discount}%</span>
            )}
            
            <div className="product-badges">
              {isNewProduct() && <span className="badge badge-new">New</span>}
              {isPopular() && <span className="badge badge-popular">Hot</span>}
              {isLowStock() && <span className="badge badge-stock">Low Stock</span>}
            </div>
            
            <button 
              className="quick-view-btn" 
              onClick={openQuickView}
              aria-label="Quick view"
            >
              Quick View
            </button>
          </div>
          
          <div className="product-info">
            <div className="product-brand">{product.brand}</div>
            <h3 className="product-name">{product.name}</h3>
            
            <div className="product-price">
              {discountedPrice ? (
                <>
                  <span className="original-price">${product.price}</span>
                  <span className="discounted-price">${discountedPrice}</span>
                </>
              ) : (
                <span>${product.price}</span>
              )}
            </div>
            
            {product.rating && (
              <div className="product-rating">
                <div className="stars-container">
                  <div 
                    className="stars-fill" 
                    style={{ width: `${(product.rating / 5) * 100}%` }}
                  >
                    ★★★★★
                  </div>
                  <div className="stars-background">☆☆☆☆☆</div>
                </div>
                <span className="rating-count">({product.reviews_count})</span>
              </div>
            )}
            
            <div className="product-details">
              <span className="product-detail">
                <i className="detail-icon color-icon" style={{ backgroundColor: product.color.toLowerCase() }}></i>
                {product.color}
              </span>
            </div>
          </div>
        </Link>
        
        <button 
          className={`add-to-cart-btn ${isAddingToCart ? 'adding' : ''}`}
          onClick={handleAddToCart}
          disabled={isAddingToCart}
        >
          {isAddingToCart ? (
            <span className="btn-adding">
              <span className="adding-dot"></span>
              <span className="adding-dot"></span>
              <span className="adding-dot"></span>
            </span>
          ) : (
            <>
              <i className="cart-icon">🛒</i>
              Add to Cart
            </>
          )}
        </button>
        
        {isLowStock() && (
          <div className="stock-warning">
            Only {product.stock} left in stock
          </div>
        )}
      </div>
      
      {showQuickView && (
        <QuickView 
          product={product} 
          onClose={() => setShowQuickView(false)} 
        />
      )}
    </>
  );
};

export default ProductCard; 