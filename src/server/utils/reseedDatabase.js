// Script to clear existing products and reseed the database
const { clearProducts, seedProducts } = require('./seedDatabase');

console.log('Starting database reseed process...');

// Clear existing products and then seed the database with new products
clearProducts((err) => {
  if (err) {
    console.error('Failed to clear products:', err);
    process.exit(1);
  }
  
  // Seed with 50 new products
  seedProducts(50);
}); 