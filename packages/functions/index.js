// Entry point for Cloud Functions Gen2
// Export the handler directly - Gen2 will handle the HTTP server
const { gcpHandler } = require('./dist/cron');

// Export as cronHandler for Gen2 entry point
exports.cronHandler = gcpHandler;
