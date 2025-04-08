const winston = require('winston');
const path = require('path');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../../logs');
const fs = require('fs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const options = {
  file: {
    level: 'info', // Log info level and above (info, warn, error)
    filename: path.join(logsDir, 'app.log'),
    handleExceptions: true,
    maxsize: 5242880, // 5MB
    maxFiles: 5,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
  },
  console: {
    level: 'debug', // Log everything in development
    handleExceptions: true,
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.printf(info => `${info.timestamp} ${info.level}: ${info.message}`)
    ),
  },
};

const logger = winston.createLogger({
  transports: [
    new winston.transports.File(options.file),
  ],
  exitOnError: false, // Do not exit on handled exceptions
});

// If we're not in production then log to the `console` with the format: 
// `${info.level}: ${info.message} ${JSON.stringify({ ...rest })}` 
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console(options.console));
}

// Create a stream object with a 'write' function that will be used by morgan (if needed)
logger.stream = {
  write: function(message, encoding) {
    // Use the 'info' level so the output will be picked up by both transports (file and console)
    logger.info(message.trim());
  },
};

module.exports = logger; 