const fs = require('fs');
const path = require('path');

const LOGS_DIR = path.join(__dirname, '..', 'api_requests');

// Ensure the directory exists
if (!fs.existsSync(LOGS_DIR)) {
  try {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
    console.log(`Created request logging directory: ${LOGS_DIR}`);
  } catch (err) {
    console.error('Failed to create request logging directory:', err);
  }
}

module.exports = (req, res, next) => {
  const timestamp = new Date().toISOString().replace(/:/g, '-');
  const randomId = Math.random().toString(36).substring(2, 8);
  const logFileName = `request_${timestamp}_${randomId}.txt`;
  const logFilePath = path.join(LOGS_DIR, logFileName);

  const logData = [
    `Timestamp: ${new Date().toISOString()}`,
    `Method: ${req.method}`,
    `URL: ${req.originalUrl || req.url}`,
    `IP Address: ${req.ip || req.connection.remoteAddress}`,
    `Headers: ${JSON.stringify(req.headers, null, 2)}`,
    `Query Params: ${JSON.stringify(req.query, null, 2)}`,
    `Body: ${JSON.stringify(req.body, null, 2)}`
  ].join('\n\n');

  fs.writeFile(logFilePath, logData, 'utf8', (err) => {
    if (err) {
      console.error('Failed to write request log file:', err);
    }
  });

  next();
};
