import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useUserActivity } from '../hooks/useUserActivity';
import { getProductById } from '../utils/api';
import './ProductPage.css';

const ProductPage = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);
  
  const { addToCart } = useCart();
  const { logActivity } = useUserActivity();
  
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const response = await getProductById(id);
        setProduct(response.product);
        
        // Log view action
        if (response.product) {
          logActivity('view', response.product);
        }
        
        setLoading(false);
      } catch (err) {
        setError('Failed to load product. Please try again later.');
        setLoading(false);
        console.error('Error fetching product:', err);
      }
    };
    
    fetchProduct();
  }, [id, logActivity]);
  
  const handleAddToCart = () => {
    if (product) {
      const productWithQuantity = { ...product, quantity };
      addToCart(productWithQuantity);
      logActivity('add', productWithQuantity);
    }
  };
  
  const handleQuantityChange = (e) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value > 0) {
      setQuantity(value);
    }
  };
  
  const handleImageError = () => {
    setImageError(true);
  };
  
  // Calculate discount price if there's a discount
  const discountedPrice = product?.discount 
    ? (product.price - (product.price * product.discount / 100)).toFixed(2) 
    : null;
  
  if (loading) {
    return <div className="loading">Loading product...</div>;
  }
  
  if (error || !product) {
    return (
      <div className="error-container">
        <div className="error-message">{error || 'Product not found'}</div>
        <Link to="/" className="back-link">Back to Products</Link>
      </div>
    );
  }
  
  return (
    <div className="product-page">
      <div className="product-container">
        <div className="product-image-section">
          <img 
            src={imageError ? '/images/products/placeholder.jpg' : product.image} 
            alt={product.name} 
            className="product-image" 
            onError={handleImageError}
            style={{ objectFit: 'fill', width: '100%', height: '100%' }}
          />
        </div>
        
        <div className="product-details">
          <h1 className="product-name">{product.name}</h1>
          
          <div className="product-price">
            {discountedPrice ? (
              <>
                <span className="original-price">${product.price}</span>
                <span className="discounted-price">${discountedPrice}</span>
                <span className="discount-badge">-{product.discount}%</span>
              </>
            ) : (
              <span className="price">${product.price}</span>
            )}
          </div>
          
          <div className="product-rating">
            <span className="stars">
              {'★'.repeat(Math.floor(product.rating))}
              {'☆'.repeat(5 - Math.floor(product.rating))}
            </span>
            <span className="rating-value">{product.rating}</span>
            <span className="reviews-count">({product.reviews_count} reviews)</span>
          </div>
          
          <div className="product-description">
            <h3>Description</h3>
            <p>{product.description}</p>
          </div>
          
          <div className="product-meta">
            <div className="meta-item">
              <span className="meta-label">Brand:</span>
              <span className="meta-value">{product.brand}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Category:</span>
              <span className="meta-value">{product.category}</span>
            </div>
            {product.color && (
              <div className="meta-item">
                <span className="meta-label">Color:</span>
                <span className="meta-value">{product.color}</span>
              </div>
            )}
            {product.weight && (
              <div className="meta-item">
                <span className="meta-label">Weight:</span>
                <span className="meta-value">{product.weight} kg</span>
              </div>
            )}
            {product.dimensions && (
              <div className="meta-item">
                <span className="meta-label">Dimensions:</span>
                <span className="meta-value">{product.dimensions}</span>
              </div>
            )}
          </div>
          
          <div className="product-actions">
            <div className="quantity-control">
              <label htmlFor="quantity">Quantity:</label>
              <div className="quantity-input-container">
                <button 
                  className="quantity-btn"
                  onClick={() => quantity > 1 && setQuantity(quantity - 1)}
                >
                  -
                </button>
                <input
                  id="quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={handleQuantityChange}
                  className="quantity-input"
                />
                <button 
                  className="quantity-btn"
                  onClick={() => setQuantity(quantity + 1)}
                >
                  +
                </button>
              </div>
            </div>
            
            <button 
              className="add-to-cart-btn" 
              onClick={handleAddToCart}
            >
              Add to Cart
            </button>
          </div>
          
          <div className="stock-info">
            <span className={`stock-status ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
              {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
            </span>
            {product.stock > 0 && product.stock <= 10 && (
              <span className="low-stock">Only {product.stock} left</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductPage; 