const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

// Получить все товары
router.get('/', productController.getAllProducts);

// Получить товар по ID
router.get('/:id', productController.getProductById);

// Создать новый товар
router.post('/', productController.createProduct);

// Обновить товар
router.put('/:id', productController.updateProduct);

// Удалить товар
router.delete('/:id', productController.deleteProduct);

module.exports = router; 