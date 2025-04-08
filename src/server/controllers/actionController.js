const Action = require('../models/action');
const crypto = require('crypto');

// Log user action
exports.logAction = (req, res) => {
  const actionData = {
    user_id: req.body.user_id || generateUserId(),
    product_id: req.body.product_id,
    price: req.body.price,
    action: req.body.action,
    session_id: req.body.session_id,
    ip_address: req.body.ip_address || req.ip,
    device_type: req.body.device_type,
    browser: req.body.browser,
    os: req.body.os,
    country: req.body.country,
    city: req.body.city,
    quantity: req.body.quantity,
    referrer: req.body.referrer,
    page_url: req.body.page_url,
    response_time: req.body.response_time
  };

  // Validate required fields
  if (!actionData.action) {
    return res.status(400).json({ error: 'Action type is required' });
  }

  Action.logAction(actionData, (err, id) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.status(201).json({
      message: 'Action logged successfully',
      actionId: id
    });
  });
};

// Get all logged actions
exports.getAllActions = (req, res) => {
  Action.getAll((err, actions) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ actions });
  });
};

// Get actions by user
exports.getActionsByUser = (req, res) => {
  const userId = req.params.userId;
  Action.getByUser(userId, (err, actions) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ actions });
  });
};

// Get actions by type
exports.getActionsByType = (req, res) => {
  const actionType = req.params.type;
  Action.getByAction(actionType, (err, actions) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ actions });
  });
};

// Export actions to CSV
exports.exportActionsToCSV = (req, res) => {
  Action.exportToCSV((err, csv) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', 'attachment; filename=actions_export.csv');
    res.send(csv);
  });
};

// Helper function to generate random user ID
function generateUserId() {
  return crypto.randomBytes(8).toString('hex');
};

// Simulate random user actions
exports.simulateActions = (req, res) => {
  const count = req.query.count || 10;
  const includeAnomalies = req.query.anomalies === 'true';
  const anomalyRatio = parseFloat(req.query.anomalyRatio) || 0.05;
  
  const simulatePromises = [];
  const userIds = [];
  
  // Create a pool of users (80% normal, 20% potential anomaly generators)
  for (let i = 0; i < 10; i++) {
    userIds.push(generateUserId());
  }
  
  // Actions to simulate
  const actions = ['view', 'add', 'purchase'];
  
  // Device types
  const deviceTypes = ['mobile', 'desktop', 'tablet'];
  
  // Browsers
  const browsers = ['Chrome', 'Firefox', 'Safari', 'Edge'];
  
  // OS
  const operatingSystems = ['Windows', 'macOS', 'iOS', 'Android', 'Linux'];
  
  for (let i = 0; i < count; i++) {
    // Decide if this is an anomaly
    const isAnomaly = includeAnomalies && Math.random() < anomalyRatio;
    
    // For anomalies, we'll use the last 20% of users (concentrated behavior)
    const userIdIndex = isAnomaly 
      ? Math.floor(Math.random() * 2) + 8 // anomaly users (last 2 of 10)
      : Math.floor(Math.random() * 8);    // normal users (first 8 of 10)
    
    const userId = userIds[userIdIndex];
    
    const actionData = {
      user_id: userId,
      product_id: Math.floor(Math.random() * 20) + 1, // Random product ID between 1-20
      price: (Math.random() * 100 + 10).toFixed(2),   // Random price between 10-110
      action: actions[Math.floor(Math.random() * actions.length)],
      session_id: crypto.randomBytes(4).toString('hex'),
      ip_address: `192.168.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`,
      device_type: deviceTypes[Math.floor(Math.random() * deviceTypes.length)],
      browser: browsers[Math.floor(Math.random() * browsers.length)],
      os: operatingSystems[Math.floor(Math.random() * operatingSystems.length)],
      country: 'United States',
      city: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix'][Math.floor(Math.random() * 5)],
      quantity: isAnomaly ? Math.floor(Math.random() * 10) + 10 : Math.floor(Math.random() * 3) + 1,
      referrer: ['google.com', 'facebook.com', 'twitter.com', 'instagram.com', 'direct'][Math.floor(Math.random() * 5)],
      page_url: `/products/${Math.floor(Math.random() * 20) + 1}`,
      response_time: Math.random() * 1000
    };
    
    // Use promise to handle the async simulation
    const promise = new Promise((resolve, reject) => {
      Action.logAction(actionData, (err, id) => {
        if (err) {
          reject(err);
        } else {
          resolve(id);
        }
      });
    });
    
    simulatePromises.push(promise);
  }
  
  // Wait for all simulations to complete
  Promise.all(simulatePromises)
    .then(results => {
      res.json({
        message: `Successfully simulated ${count} actions`,
        anomaliesIncluded: includeAnomalies,
        anomalyRatio: anomalyRatio
      });
    })
    .catch(error => {
      res.status(500).json({ error: error.message });
    });
}; 