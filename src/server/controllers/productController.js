const Product = require('../models/product');

// Get all products
exports.getAllProducts = (req, res) => {
  Product.getAll((err, products) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ products });
  });
};

// Get a single product by ID
exports.getProductById = (req, res) => {
  const id = req.params.id;
  Product.getById(id, (err, product) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product });
  });
};

// Create a new product
exports.createProduct = (req, res) => {
  const product = {
    name: req.body.name,
    description: req.body.description,
    price: req.body.price,
    category: req.body.category,
    image: req.body.image,
    stock: req.body.stock,
    discount: req.body.discount,
    brand: req.body.brand,
    weight: req.body.weight,
    dimensions: req.body.dimensions,
    color: req.body.color
  };

  // Validate required fields
  if (!product.name || !product.price) {
    return res.status(400).json({ error: 'Name and price are required' });
  }

  Product.create(product, (err, id) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.status(201).json({ 
      message: 'Product created successfully',
      productId: id
    });
  });
};

// Update a product
exports.updateProduct = (req, res) => {
  const id = req.params.id;
  const product = {
    name: req.body.name,
    description: req.body.description,
    price: req.body.price,
    category: req.body.category,
    image: req.body.image,
    stock: req.body.stock,
    discount: req.body.discount,
    brand: req.body.brand,
    weight: req.body.weight,
    dimensions: req.body.dimensions,
    color: req.body.color,
    rating: req.body.rating,
    reviews_count: req.body.reviews_count
  };

  Product.update(id, product, (err, changes) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (changes === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ 
      message: 'Product updated successfully' 
    });
  });
};

// Delete a product
exports.deleteProduct = (req, res) => {
  const id = req.params.id;
  Product.delete(id, (err, changes) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (changes === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ 
      message: 'Product deleted successfully' 
    });
  });
}; 