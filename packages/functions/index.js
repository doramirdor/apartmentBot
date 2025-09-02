// This file is used by GCP Functions to find the exported functions
// It imports from direct files

// Simple direct export for simple test
const simpleTest = require('./simple-function');
exports.simpleTestHandler = simpleTest.simpleTestHandler;

// Direct test export
const directTest = require('./function');
exports.directTestHandler = directTest.directTestHandler;

// Note: Other handlers are temporarily disabled as they're using ES modules
// Once we fix the ES/CJS compatibility issue, we can re-enable them 