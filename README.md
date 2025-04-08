# Shop Simulator
ngrok http http://localhost:3000    
A web application that simulates an online store to generate user activity data for anomaly detection analysis using machine learning methods.

## Overview

This application consists of:

- **Frontend**: React SPA with shopping cart functionality and user activity tracking
- **Backend**: Node.js + Express API server 
- **Database**: SQLite database storing product information and user actions
- **ML Service**: Python/Flask application for anomaly detection

The system collects detailed data about user actions and allows simulating both normal user behavior and anomalies for subsequent analysis.

## Features

- Product catalog with filtering by category
- Shopping cart with full functionality (add/remove/update)
- Checkout process and order completion
- Detailed tracking of user actions
- Simulation tool to generate user activity data
- Anomaly generation capabilities
- CSV export for data analysis

## Setup and Installation

### Prerequisites

- Node.js (v14+)
- npm (v6+)

### Installation Steps

1. Clone the repository
```
git clone https://github.com/yourusername/shop-simulator.git
cd shop-simulator
```

2. Install all dependencies (server and client)
```
npm run setup
```

3. Run the application in different modes:

   - Start only the backend server:
   ```
   npm start
   ```
   
   - Start backend server with automatic reload (development):
   ```
   npm run server
   ```
   
   - Start frontend client only:
   ```
   npm run client
   ```
   
   - Start both backend and frontend (without ML service):
   ```
   npm run dev
   ```
   
   - Start all services (backend, frontend, and ML service):
   ```
   npm run start:all
   ```

4. Clean up unnecessary files and optimize project structure:
```
npm run cleanup
```

The server will run on port 5000, the client will be available at http://localhost:3000, and the ML service will run on port 5001.

## Project Structure

```
/src
├── client/             # React frontend
│   ├── public/         # Static files
│   └── src/            # React source files
│       ├── components/ # Reusable components
│       ├── contexts/   # React contexts 
│       ├── hooks/      # Custom hooks
│       ├── pages/      # Main page components
│       └── utils/      # Utility functions
├── db/                 # Database files
├── server/             # Express backend
│   ├── config/         # Server configuration
│   ├── controllers/    # API controllers
│   ├── middleware/     # Express middleware
│   ├── models/         # Database models
│   ├── routes/         # API routes
│   └── utils/          # Server utilities
└── server.js           # Main server file
```

## Usage

### Normal Usage

1. Browse the product catalog
2. Add items to your cart
3. Proceed to checkout and complete the order

### Simulator Usage

1. Navigate to the Simulator page
2. Set the number of actions to simulate
3. Toggle anomaly generation on/off
4. Adjust the anomaly ratio if needed
5. Run the simulation
6. Export the generated data as CSV for analysis

## Data Collection

The application collects the following data for each user action:

- User ID (generated on first visit)
- Session ID
- Action type (view, add, purchase, etc.)
- Product information
- Device information
- Browser and OS
- Timestamp
- Response time
- and more...

## Author

Your Name 