const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Helper function to handle fetch responses
const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'API request failed');
  }
  return response.json();
};

// Обрабатываем ответ от API, чтобы подготовить пути к изображениям
const processProductImages = (products) => {
  return products.map(product => {
    // Если у продукта уже есть локальный путь к изображению, оставляем его
    if (product.image && !product.image.includes('http')) {
      return product;
    }
    
    // Иначе устанавливаем путь к локальному изображению
    return {
      ...product,
      image: `/images/products/product-${product.id}.jpg`
    };
  });
};

// Get all products
export const getProducts = async () => {
  try {
    const response = await fetch('/api/products');
    const data = await response.json();
    
    // Обрабатываем пути к изображениям
    if (data && data.products) {
      data.products = processProductImages(data.products);
    }
    
    return data;
  } catch (error) {
    console.error('Error fetching products:', error);
    throw error;
  }
};

// Get a single product by ID
export const getProductById = async (id) => {
  try {
    const response = await fetch(`/api/products/${id}`);
    const data = await response.json();
    
    // Обрабатываем путь к изображению
    if (data && data.product) {
      data.product = processProductImages([data.product])[0];
    }
    
    return data;
  } catch (error) {
    console.error(`Error fetching product ${id}:`, error);
    throw error;
  }
};

// Log user action
export const logUserAction = async (actionData) => {
  try {
    const response = await fetch(`${API_URL}/actions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(actionData)
    });
    return handleResponse(response);
  } catch (error) {
    console.error('Error logging user action:', error);
    throw error;
  }
};

// Get all actions
export const getAllActions = async () => {
  try {
    const response = await fetch(`${API_URL}/actions`);
    return handleResponse(response);
  } catch (error) {
    console.error('Error fetching actions:', error);
    throw error;
  }
};

// Export actions to CSV
export const exportActionsToCSV = async () => {
  try {
    const response = await fetch(`${API_URL}/actions/export/csv`);
    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Failed to export actions to CSV');
    }
    return response.blob();
  } catch (error) {
    console.error('Error exporting actions to CSV:', error);
    throw error;
  }
};

// Simulate actions
export const simulateActions = async (count = 10, includeAnomalies = false, anomalyRatio = 0.05) => {
  try {
    const response = await fetch(
      `${API_URL}/actions/simulate?count=${count}&anomalies=${includeAnomalies}&anomalyRatio=${anomalyRatio}`
    );
    return handleResponse(response);
  } catch (error) {
    console.error('Error simulating actions:', error);
    throw error;
  }
}; 