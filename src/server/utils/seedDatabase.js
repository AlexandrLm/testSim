const db = require('../config/database');
const faker = require('faker');
const path = require('path');
const fs = require('fs');

// Function to seed the database with products
function seedProducts(count = 50) {
  console.log(`Seeding database with ${count} products...`);
  
  // Categories for products
  const categories = [
    'Electronics', 'Clothing', 'Home & Kitchen', 'Books', 'Sports',
    'Toys', 'Beauty', 'Health', 'Automotive', 'Grocery', 'Jewelry',
    'Garden', 'Art', 'Music', 'Office', 'Baby', 'Pet Supplies'
  ];
  
  // Brands for products
  const brands = [
    'TechGiant', 'FashionHub', 'HomeEssentials', 'BookWorld',
    'SportMaster', 'ToyLand', 'BeautyPro', 'HealthPlus', 'AutoZone', 'GroceryFresh',
    'JewelCraft', 'GardenLife', 'ArtSpace', 'MusicWorld', 'OfficePro',
    'BabyJoy', 'PetLover', 'EcoFriendly', 'DigitalPro', 'LuxuryLife'
  ];
  
  // Colors
  const colors = [
    'Red', 'Blue', 'Green', 'Black', 'White', 'Yellow', 'Purple', 
    'Orange', 'Pink', 'Gray', 'Brown', 'Silver', 'Gold', 'Turquoise',
    'Navy', 'Mint', 'Coral', 'Lavender', 'Beige', 'Teal', 'Maroon'
  ];
  
  // Product name prefixes to create more diverse products
  const prefixes = [
    'Premium', 'Ultra', 'Deluxe', 'Essential', 'Professional', 'Classic', 'Modern',
    'Smart', 'Eco', 'Compact', 'Portable', 'Wireless', 'Digital', 'Organic',
    'Handmade', 'Vintage', 'Luxury', 'Budget', 'All-in-One', 'Multi-function'
  ];
  
  // Create products
  const statement = db.prepare(`
    INSERT INTO products (
      name, description, price, category, image, stock,
      discount, brand, weight, dimensions, color, rating, reviews_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  for (let i = 0; i < count; i++) {
    const category = categories[Math.floor(Math.random() * categories.length)];
    const brand = brands[Math.floor(Math.random() * brands.length)];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    
    // Generate more varied price ranges based on category
    let priceMin = 10, priceMax = 1000;
    if (category === 'Electronics' || category === 'Jewelry') {
      priceMin = 50;
      priceMax = 2000;
    } else if (category === 'Books' || category === 'Grocery') {
      priceMin = 5;
      priceMax = 100;
    } else if (category === 'Clothing' || category === 'Beauty') {
      priceMin = 15;
      priceMax = 300;
    }
    
    // Generate a more descriptive name
    let productName = faker.commerce.productName();
    if (Math.random() > 0.5) {
      productName = `${prefix} ${productName}`;
    }
    
    // Generate more detailed descriptions
    const features = [
      faker.commerce.productAdjective(),
      faker.commerce.productAdjective(),
      faker.commerce.productMaterial()
    ];
    
    const description = `${faker.commerce.productDescription()} Made with ${features[2]}, this ${features[0]} and ${features[1]} ${category.slice(0, -1).toLowerCase() || category.toLowerCase()} is perfect for everyday use. ${brand} brings you the best quality products at affordable prices.`;
    
    const product = {
      name: productName,
      description: description,
      price: parseFloat(faker.commerce.price(priceMin, priceMax, 2)),
      category: category,
      image: `/images/products/product-${i + 1}.jpg`,
      stock: Math.floor(Math.random() * 100) + 10,
      discount: Math.floor(Math.random() * 40),  // 0-40% discount
      brand: brand,
      weight: (Math.random() * 10).toFixed(2), // Weight in kg
      dimensions: `${Math.floor(Math.random() * 50) + 10}x${Math.floor(Math.random() * 50) + 10}x${Math.floor(Math.random() * 20) + 5}`,
      color: color,
      rating: (Math.random() * 2 + 3).toFixed(1), // Better ratings between 3.0-5.0
      reviews_count: Math.floor(Math.random() * 1000) // More reviews
    };
    
    statement.run(
      product.name,
      product.description,
      product.price,
      product.category,
      product.image,
      product.stock,
      product.discount,
      product.brand,
      product.weight,
      product.dimensions,
      product.color,
      product.rating,
      product.reviews_count
    );
  }
  
  statement.finalize();
  console.log('Database seeded successfully!');
}

// Function to clear existing products
function clearProducts(callback) {
  console.log('Clearing existing products...');
  db.run('DELETE FROM products', (err) => {
    if (err) {
      console.error('Error clearing products:', err);
      return callback && callback(err);
    }
    console.log('Products cleared successfully!');
    callback && callback(null);
  });
}

// Check if products already exist
db.get('SELECT COUNT(*) as count FROM products', (err, result) => {
  if (err) {
    console.error('Error checking products count:', err);
    return;
  }
  
  if (result.count === 0) {
    // No products, seed the database
    seedProducts();
  } else {
    console.log(`Database already has ${result.count} products. Skipping seed.`);
  }
});

module.exports = { seedProducts, clearProducts }; 