import React, { useState, useEffect } from 'react';
import { getAllActions, simulateActions, exportActionsToCSV } from '../utils/api';
import './SimulatorPage.css';

const SimulatorPage = () => {
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [simulationLoading, setSimulationLoading] = useState(false);
  const [simulationSuccess, setSimulationSuccess] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  
  // Simulation form state
  const [simulationParams, setSimulationParams] = useState({
    count: 50,
    includeAnomalies: true,
    anomalyRatio: 0.05 // 5% anomalies
  });
  
  // Fetch actions on component mount
  useEffect(() => {
    fetchActions();
  }, []);
  
  // Fetch all actions
  const fetchActions = async () => {
    try {
      setLoading(true);
      const response = await getAllActions();
      setActions(response.actions);
      setLoading(false);
    } catch (err) {
      setError('Error fetching actions. Please try again.');
      setLoading(false);
      console.error('Error fetching actions:', err);
    }
  };
  
  // Handle simulation form change
  const handleParamChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Handle checkbox vs. other inputs
    const newValue = type === 'checkbox' ? checked : value;
    
    setSimulationParams(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(newValue) : newValue
    }));
  };
  
  // Run simulation
  const handleSimulate = async (e) => {
    e.preventDefault();
    
    try {
      setSimulationLoading(true);
      setSimulationSuccess(false);
      
      await simulateActions(
        simulationParams.count,
        simulationParams.includeAnomalies,
        simulationParams.anomalyRatio
      );
      
      setSimulationSuccess(true);
      
      // Refresh actions list
      await fetchActions();
    } catch (err) {
      setError('Error running simulation. Please try again.');
      console.error('Error simulating actions:', err);
    } finally {
      setSimulationLoading(false);
    }
  };
  
  // Export actions to CSV
  const handleExport = async () => {
    try {
      setExportLoading(true);
      const blob = await exportActionsToCSV();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'user_actions.csv';
      
      // Trigger download
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Error exporting data. Please try again.');
      console.error('Error exporting to CSV:', err);
    } finally {
      setExportLoading(false);
    }
  };
  
  // Format date for display
  const formatDate = (dateString) => {
    const options = { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };
  
  return (
    <div className="simulator-page">
      <h1>Activity Simulator</h1>
      
      <div className="simulator-grid">
        <div className="simulator-controls">
          <div className="simulator-card">
            <h2>Generate User Activity</h2>
            <p>
              Use this tool to simulate user activity on the website.
              You can control the number of actions and whether to include anomalies.
            </p>
            
            <form onSubmit={handleSimulate} className="simulator-form">
              <div className="form-group">
                <label htmlFor="count">Number of Actions</label>
                <input
                  type="number"
                  id="count"
                  name="count"
                  min="1"
                  max="1000"
                  value={simulationParams.count}
                  onChange={handleParamChange}
                />
              </div>
              
              <div className="form-group checkbox-group">
                <input
                  type="checkbox"
                  id="includeAnomalies"
                  name="includeAnomalies"
                  checked={simulationParams.includeAnomalies}
                  onChange={handleParamChange}
                />
                <label htmlFor="includeAnomalies">Include Anomalies</label>
              </div>
              
              {simulationParams.includeAnomalies && (
                <div className="form-group">
                  <label htmlFor="anomalyRatio">Anomaly Ratio (%)</label>
                  <input
                    type="number"
                    id="anomalyRatio"
                    name="anomalyRatio"
                    min="0.01"
                    max="1"
                    step="0.01"
                    value={simulationParams.anomalyRatio}
                    onChange={handleParamChange}
                  />
                  <small>Percentage of actions that will be anomalous (0.01 to 1.0)</small>
                </div>
              )}
              
              <button
                type="submit"
                className="simulate-btn"
                disabled={simulationLoading}
              >
                {simulationLoading ? 'Simulating...' : 'Run Simulation'}
              </button>
              
              {simulationSuccess && (
                <div className="success-message">
                  Simulation completed successfully!
                </div>
              )}
            </form>
          </div>
          
          <div className="simulator-card">
            <h2>Export Data</h2>
            <p>
              Export all user activity data to a CSV file for analysis 
              with machine learning tools.
            </p>
            
            <button
              className="export-btn"
              onClick={handleExport}
              disabled={exportLoading || actions.length === 0}
            >
              {exportLoading ? 'Exporting...' : 'Export to CSV'}
            </button>
            
            {actions.length === 0 && !loading && (
              <div className="info-message">
                No data available to export. Run a simulation first.
              </div>
            )}
          </div>
        </div>
        
        <div className="data-display">
          <div className="simulator-card">
            <h2>Recent Activity Data</h2>
            
            {loading ? (
              <div className="loading-message">Loading data...</div>
            ) : error ? (
              <div className="error-message">{error}</div>
            ) : actions.length === 0 ? (
              <div className="info-message">
                No activity data yet. Run a simulation to generate data.
              </div>
            ) : (
              <>
                <div className="actions-summary">
                  <div className="summary-item">
                    <span className="summary-value">{actions.length}</span>
                    <span className="summary-label">Total Actions</span>
                  </div>
                  
                  <div className="summary-item">
                    <span className="summary-value">
                      {new Set(actions.map(action => action.user_id)).size}
                    </span>
                    <span className="summary-label">Unique Users</span>
                  </div>
                  
                  <div className="summary-item">
                    <span className="summary-value">
                      {actions.filter(action => action.action === 'purchase').length}
                    </span>
                    <span className="summary-label">Purchases</span>
                  </div>
                </div>
                
                <div className="actions-table-container">
                  <table className="actions-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th>Action</th>
                        <th>Product</th>
                        <th>Device</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {actions.slice(0, 100).map(action => (
                        <tr key={action.id}>
                          <td>{action.id}</td>
                          <td title={action.user_id}>
                            {action.user_id ? action.user_id.substring(0, 8) + '...' : 'Unknown'}
                          </td>
                          <td className={`action-type action-${action.action}`}>
                            {action.action}
                          </td>
                          <td>{action.product_id || 'N/A'}</td>
                          <td>{action.device_type || 'Unknown'}</td>
                          <td>{formatDate(action.timestamp)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {actions.length > 100 && (
                    <div className="table-footnote">
                      Showing 100 of {actions.length} actions. Export to CSV to view all data.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SimulatorPage; 