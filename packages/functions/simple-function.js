// Simple test function
exports.simpleTestHandler = async (req, res) => {
  try {
    console.log("Starting simple test function...");
    
    // Return a simple response
    res.status(200).send({
      message: 'Simple test successful',
      time: new Date().toISOString()
    });
  } catch (error) {
    console.error('Simple test failed:', error);
    res.status(500).send({
      error: 'Simple test function failed',
      details: error.message || String(error)
    });
  }
}; 