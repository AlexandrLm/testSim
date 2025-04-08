const db = require('../config/database');
const logger = require('../config/logger');

/**
 * Get a paginated list of detected anomalies, newest first.
 */
exports.getAnomalies = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 25;
  const offset = (page - 1) * limit;

  try {
    // Query to get the total count of anomalies
    const countSql = `SELECT COUNT(*) as count FROM detected_anomalies`;
    db.get(countSql, [], (err, countRow) => {
      if (err) {
        logger.error('Error fetching anomaly count:', err);
        return res.status(500).json({ message: 'Ошибка получения количества аномалий' });
      }

      const totalAnomalies = countRow.count;
      const totalPages = Math.ceil(totalAnomalies / limit);

      // Query to get the paginated list of anomalies
      const sql = `
        SELECT id, anomaly_type, severity, details, timestamp, ai_comment
        FROM detected_anomalies
        ORDER BY timestamp DESC
        LIMIT ? OFFSET ?
      `;

      db.all(sql, [limit, offset], (err, rows) => {
        if (err) {
          logger.error('Error fetching anomalies:', err);
          return res.status(500).json({ message: 'Ошибка получения списка аномалий' });
        }

        // Attempt to parse JSON details
        const anomalies = rows.map(row => {
          try {
            return { ...row, details: JSON.parse(row.details || '{}') };
          } catch (parseError) {
            logger.warn(`Failed to parse details JSON for anomaly ID ${row.id}: ${parseError.message}`);
            return { ...row, details: { error: 'Invalid JSON data' } }; // Provide fallback
          }
        });

        res.json({
          anomalies,
          currentPage: page,
          totalPages,
          totalAnomalies
        });
      });
    });
  } catch (error) {
    logger.error('Unexpected error in getAnomalies:', error);
    res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
}; 