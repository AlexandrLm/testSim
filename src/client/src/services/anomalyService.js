import axios from 'axios'; // Assuming you use axios

const API_URL = '/api/anomalies'; // Adjust if your API prefix is different

/**
 * Fetches detected anomalies from the server.
 * Requires authentication token (assuming it's handled by axios interceptors or passed). 
 */
const getAnomalies = async (page = 1, limit = 25) => {
  try {
    // Retrieve the token from local storage or state management
    const token = localStorage.getItem('token'); // Adjust if stored differently
    if (!token) {
      throw new Error('Authentication token not found.');
    }

    const config = {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      params: {
        page,
        limit,
      },
    };

    const response = await axios.get(API_URL, config);
    return response.data; // { anomalies, currentPage, totalPages, totalAnomalies }
  } catch (error) {
    console.error('Error fetching anomalies:', error.response?.data?.message || error.message);
    // Handle error appropriately in the UI (e.g., show a notification)
    throw error; // Re-throw for the component to handle
  }
};

const anomalyService = {
  getAnomalies,
};

export default anomalyService; 