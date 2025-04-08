import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useUserActivity } from '../hooks/useUserActivity';
import './CartPage.css';

const CartPage = () => {
  const navigate = useNavigate();
  const { cart, total, removeFromCart, updateQuantity, clearCart } = useCart();
  const { logActivity } = useUserActivity();
  
  const handleQuantityChange = (productId, quantity) => {
    updateQuantity(productId, quantity);
    
    const product = cart.find(item => item.id === productId);
    if (product) {
      logActivity('update', { ...product, quantity });
    }
  };
  
  const handleRemoveItem = (product) => {
    removeFromCart(product.id);
    logActivity('remove', product);
  };
  
  const handleCheckout = () => {
    // Log the checkout action with all cart items
    logActivity('checkout', { items: cart, total });
    
    // Go to checkout page
    navigate('/checkout');
  };
  
  if (cart.length === 0) {
    return (
      <div className="empty-cart">
        <h2>Your cart is empty</h2>
        <p>Looks like you haven't added any products to your cart yet.</p>
        <Link to="/" className="continue-shopping-btn">
          Continue Shopping
        </Link>
      </div>
    );
  }
  
  return (
    <div className="cart-page">
      <h1>Your Cart</h1>
      
      <div className="cart-container">
        <div className="cart-items">
          <div className="cart-header">
            <span className="product-column">Product</span>
            <span className="price-column">Price</span>
            <span className="quantity-column">Quantity</span>
            <span className="total-column">Total</span>
            <span className="actions-column"></span>
          </div>
          
          {cart.map(item => {
            // Calculate discount price if there's a discount
            const discountedPrice = item.discount 
              ? (item.price - (item.price * item.discount / 100)).toFixed(2) 
              : item.price;
            
            // Calculate item total
            const itemTotal = (discountedPrice * item.quantity).toFixed(2);
            
            return (
              <div key={item.id} className="cart-item">
                <div className="product-column">
                  <div className="product-info">
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="product-image" 
                    />
                    <div className="product-details">
                      <Link to={`/product/${item.id}`} className="product-name">
                        {item.name}
                      </Link>
                      {item.discount > 0 && (
                        <span className="discount-badge">-{item.discount}%</span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="price-column">
                  {item.discount > 0 ? (
                    <div className="product-price">
                      <span className="original-price">${item.price}</span>
                      <span className="discounted-price">${discountedPrice}</span>
                    </div>
                  ) : (
                    <span className="product-price">${item.price}</span>
                  )}
                </div>
                
                <div className="quantity-column">
                  <div className="quantity-control">
                    <button 
                      className="quantity-btn"
                      onClick={() => handleQuantityChange(item.id, Math.max(1, item.quantity - 1))}
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        if (!isNaN(value) && value > 0) {
                          handleQuantityChange(item.id, value);
                        }
                      }}
                      className="quantity-input"
                    />
                    <button 
                      className="quantity-btn"
                      onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                
                <div className="total-column">
                  <span className="item-total">${itemTotal}</span>
                </div>
                
                <div className="actions-column">
                  <button 
                    className="remove-btn"
                    onClick={() => handleRemoveItem(item)}
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="cart-summary">
          <h2>Order Summary</h2>
          
          <div className="summary-item">
            <span className="summary-label">Subtotal</span>
            <span className="summary-value">${total.toFixed(2)}</span>
          </div>
          
          <div className="summary-item">
            <span className="summary-label">Shipping</span>
            <span className="summary-value">Free</span>
          </div>
          
          <div className="summary-total">
            <span className="summary-label">Total</span>
            <span className="summary-value">${total.toFixed(2)}</span>
          </div>
          
          <button 
            className="checkout-btn" 
            onClick={handleCheckout}
          >
            Proceed to Checkout
          </button>
          
          <button 
            className="clear-cart-btn"
            onClick={() => {
              clearCart();
              logActivity('clear_cart');
            }}
          >
            Clear Cart
          </button>
          
          <Link to="/" className="continue-shopping-link">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CartPage; 