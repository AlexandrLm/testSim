import React, { useState, useEffect } from 'react';
import ProductCard from './ProductCard';
import { getProducts } from '../utils/api';
import './ProductList.css';

const ProductList = ({ category }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await getProducts();
        
        let filteredProducts = response.products;
        
        // Filter by category if provided
        if (category && category !== 'All') {
          filteredProducts = filteredProducts.filter(
            product => product.category === category
          );
        }
        
        setProducts(filteredProducts);
        setLoading(false);
      } catch (err) {
        setError('Failed to load products. Please try again later.');
        setLoading(false);
        console.error('Error fetching products:', err);
      }
    };
    
    fetchProducts();
  }, [category]);
  
  if (loading) {
    return <div className="loading">Loading products...</div>;
  }
  
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  
  if (products.length === 0) {
    return (
      <div className="no-products">
        No products found
        {category && ` in the ${category} category`}.
      </div>
    );
  }
  
  return (
    <div className="product-list">
      {products.map(product => (
        <div key={product.id} className="product-item">
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  );
};

export default ProductList; 