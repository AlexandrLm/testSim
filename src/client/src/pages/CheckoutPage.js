import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useUserActivity } from '../hooks/useUserActivity';
import './CheckoutPage.css';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, total, clearCart } = useCart();
  const { logActivity } = useUserActivity();
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    address: '',
    city: '',
    zipCode: '',
    country: '',
    cardName: '',
    cardNumber: '',
    expiration: '',
    cvv: ''
  });
  
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  
  const validateForm = () => {
    const errors = {};
    
    if (!formData.firstName.trim()) errors.firstName = 'First name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errors.email = 'Email is invalid';
    if (!formData.address.trim()) errors.address = 'Address is required';
    if (!formData.city.trim()) errors.city = 'City is required';
    if (!formData.zipCode.trim()) errors.zipCode = 'ZIP code is required';
    if (!formData.country.trim()) errors.country = 'Country is required';
    if (!formData.cardName.trim()) errors.cardName = 'Name on card is required';
    if (!formData.cardNumber.trim()) errors.cardNumber = 'Card number is required';
    else if (!/^\d{16}$/.test(formData.cardNumber.replace(/\s/g, ''))) 
      errors.cardNumber = 'Card number must be 16 digits';
    if (!formData.expiration.trim()) errors.expiration = 'Expiration date is required';
    else if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(formData.expiration))
      errors.expiration = 'Format must be MM/YY';
    if (!formData.cvv.trim()) errors.cvv = 'CVV is required';
    else if (!/^\d{3,4}$/.test(formData.cvv)) errors.cvv = 'CVV must be 3-4 digits';
    
    return errors;
  };
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = validateForm();
    setFormErrors(errors);
    
    if (Object.keys(errors).length === 0) {
      try {
        setIsSubmitting(true);
        
        // Simulate API call with timeout
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Log purchase action
        const purchaseData = {
          items: cart,
          total,
          customer: {
            name: `${formData.firstName} ${formData.lastName}`,
            email: formData.email,
            address: formData.address,
            city: formData.city,
            zipCode: formData.zipCode,
            country: formData.country
          }
        };
        
        logActivity('purchase', purchaseData);
        
        // Clear cart and show success message
        clearCart();
        setOrderComplete(true);
        
        // Reset form
        setFormData({
          firstName: '',
          lastName: '',
          email: '',
          address: '',
          city: '',
          zipCode: '',
          country: '',
          cardName: '',
          cardNumber: '',
          expiration: '',
          cvv: ''
        });
      } catch (error) {
        console.error('Error processing order:', error);
      } finally {
        setIsSubmitting(false);
      }
    }
  };
  
  if (orderComplete) {
    return (
      <div className="order-success">
        <div className="success-icon">✓</div>
        <h2>Thank you for your order!</h2>
        <p>Your order has been received and is now being processed.</p>
        <p>A confirmation email has been sent to {formData.email}.</p>
        <button
          className="continue-btn"
          onClick={() => navigate('/')}
        >
          Continue Shopping
        </button>
      </div>
    );
  }
  
  if (cart.length === 0) {
    return (
      <div className="empty-checkout">
        <h2>Your cart is empty</h2>
        <p>Please add some products to your cart before proceeding to checkout.</p>
        <button
          className="continue-btn"
          onClick={() => navigate('/')}
        >
          Return to Shop
        </button>
      </div>
    );
  }
  
  return (
    <div className="checkout-page">
      <h1>Checkout</h1>
      
      <div className="checkout-container">
        <form className="checkout-form" onSubmit={handleSubmit}>
          <div className="form-section">
            <h2>Shipping Information</h2>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name*</label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  className={formErrors.firstName ? 'input-error' : ''}
                />
                {formErrors.firstName && (
                  <span className="error-message">{formErrors.firstName}</span>
                )}
              </div>
              
              <div className="form-group">
                <label htmlFor="lastName">Last Name*</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  className={formErrors.lastName ? 'input-error' : ''}
                />
                {formErrors.lastName && (
                  <span className="error-message">{formErrors.lastName}</span>
                )}
              </div>
            </div>
            
            <div className="form-group">
              <label htmlFor="email">Email Address*</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={formErrors.email ? 'input-error' : ''}
              />
              {formErrors.email && (
                <span className="error-message">{formErrors.email}</span>
              )}
            </div>
            
            <div className="form-group">
              <label htmlFor="address">Address*</label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className={formErrors.address ? 'input-error' : ''}
              />
              {formErrors.address && (
                <span className="error-message">{formErrors.address}</span>
              )}
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="city">City*</label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className={formErrors.city ? 'input-error' : ''}
                />
                {formErrors.city && (
                  <span className="error-message">{formErrors.city}</span>
                )}
              </div>
              
              <div className="form-group">
                <label htmlFor="zipCode">ZIP / Postal Code*</label>
                <input
                  type="text"
                  id="zipCode"
                  name="zipCode"
                  value={formData.zipCode}
                  onChange={handleChange}
                  className={formErrors.zipCode ? 'input-error' : ''}
                />
                {formErrors.zipCode && (
                  <span className="error-message">{formErrors.zipCode}</span>
                )}
              </div>
            </div>
            
            <div className="form-group">
              <label htmlFor="country">Country*</label>
              <select
                id="country"
                name="country"
                value={formData.country}
                onChange={handleChange}
                className={formErrors.country ? 'input-error' : ''}
              >
                <option value="">Select country</option>
                <option value="USA">United States</option>
                <option value="CAN">Canada</option>
                <option value="UK">United Kingdom</option>
                <option value="AUS">Australia</option>
                <option value="GER">Germany</option>
              </select>
              {formErrors.country && (
                <span className="error-message">{formErrors.country}</span>
              )}
            </div>
          </div>
          
          <div className="form-section">
            <h2>Payment Information</h2>
            
            <div className="form-group">
              <label htmlFor="cardName">Name on Card*</label>
              <input
                type="text"
                id="cardName"
                name="cardName"
                value={formData.cardName}
                onChange={handleChange}
                className={formErrors.cardName ? 'input-error' : ''}
              />
              {formErrors.cardName && (
                <span className="error-message">{formErrors.cardName}</span>
              )}
            </div>
            
            <div className="form-group">
              <label htmlFor="cardNumber">Card Number*</label>
              <input
                type="text"
                id="cardNumber"
                name="cardNumber"
                placeholder="XXXX XXXX XXXX XXXX"
                value={formData.cardNumber}
                onChange={handleChange}
                className={formErrors.cardNumber ? 'input-error' : ''}
              />
              {formErrors.cardNumber && (
                <span className="error-message">{formErrors.cardNumber}</span>
              )}
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="expiration">Expiration Date*</label>
                <input
                  type="text"
                  id="expiration"
                  name="expiration"
                  placeholder="MM/YY"
                  value={formData.expiration}
                  onChange={handleChange}
                  className={formErrors.expiration ? 'input-error' : ''}
                />
                {formErrors.expiration && (
                  <span className="error-message">{formErrors.expiration}</span>
                )}
              </div>
              
              <div className="form-group">
                <label htmlFor="cvv">CVV*</label>
                <input
                  type="text"
                  id="cvv"
                  name="cvv"
                  placeholder="XXX"
                  value={formData.cvv}
                  onChange={handleChange}
                  className={formErrors.cvv ? 'input-error' : ''}
                />
                {formErrors.cvv && (
                  <span className="error-message">{formErrors.cvv}</span>
                )}
              </div>
            </div>
          </div>
          
          <div className="form-actions">
            <button
              type="button"
              className="back-btn"
              onClick={() => navigate('/cart')}
            >
              Back to Cart
            </button>
            
            <button
              type="submit"
              className="place-order-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Processing...' : 'Place Order'}
            </button>
          </div>
        </form>
        
        <div className="order-summary">
          <h2>Order Summary</h2>
          
          <div className="order-items">
            {cart.map(item => {
              // Calculate discount price if there's a discount
              const price = item.discount 
                ? (item.price - (item.price * item.discount / 100)).toFixed(2) 
                : item.price;
                
              return (
                <div key={item.id} className="order-item">
                  <div className="item-details">
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="item-image" 
                    />
                    <div className="item-info">
                      <span className="item-name">{item.name}</span>
                      <span className="item-quantity">Qty: {item.quantity}</span>
                    </div>
                  </div>
                  <span className="item-price">${(price * item.quantity).toFixed(2)}</span>
                </div>
              );
            })}
          </div>
          
          <div className="summary-line">
            <span>Subtotal</span>
            <span>${total.toFixed(2)}</span>
          </div>
          
          <div className="summary-line">
            <span>Shipping</span>
            <span>Free</span>
          </div>
          
          <div className="summary-line total">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage; 