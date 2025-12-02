"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testHandler = void 0;
const storage_1 = require("@google-cloud/storage");
// Simple test function that doesn't use Secret Manager
const testHandler = async (req, res) => {
    try {
        console.log("Starting test function...");
        // Log the environment for debugging
        console.log("Environment variables:");
        console.log(`- GCP_PROJECT_ID: ${process.env.GCP_PROJECT_ID || 'apartments-454516'}`);
        console.log(`- IS_LOCAL: ${process.env.IS_LOCAL || 'false'}`);
        // Test GCS access
        const storage = new storage_1.Storage();
        const bucketName = 'stuy-data-prod';
        // Test if bucket exists
        try {
            const [exists] = await storage.bucket(bucketName).exists();
            console.log(`Bucket ${bucketName} exists: ${exists}`);
            if (exists) {
                // Try listing files
                const [files] = await storage.bucket(bucketName).getFiles();
                console.log('Files in bucket:');
                files.forEach(file => {
                    console.log(`- ${file.name}`);
                });
            }
        }
        catch (error) {
            console.error('Error accessing bucket:', error);
        }
        // Test unit data parsing
        const testUnit = {
            unitSpk: "P~NYPC21~B~530~U~09-G",
            bedrooms: 2,
            bathrooms: 2,
            price: 7555,
            sqft: 1211,
            unitNumber: "09-G",
            availableDate: "2024-10-01T00:00:00Z",
            property: { name: "Peter Cooper Village" },
            building: { address: "530 EAST 23RD STREET" },
            finish: { name: "Modern" },
            amenities: [
                { friendlyDescription: "East River view" },
                { friendlyDescription: "9th floor" }
            ],
            incentives: ["Free WiFi & Cable for 1 YR"]
        };
        const unitInfo = getUnitDataForEmail(testUnit);
        // Include API key and service account info in response
        const apiKey = 'AIzaSyDfF7ZcDwXyJOHD4i-gKlL89JbDk2oG8Z4';
        const serviceAccount = 'apartments-454516@appspot.gserviceaccount.com';
        // Return all test results
        res.status(200).send({
            message: 'Test completed successfully',
            storageTest: 'See logs for details',
            unitData: unitInfo,
            credentials: {
                apiKey: apiKey.substring(0, 5) + '...' + apiKey.substring(apiKey.length - 5), // Only show partial key for security
                serviceAccount
            },
            time: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Test function failed:', error);
        res.status(500).send({
            error: 'Test function failed',
            details: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.testHandler = testHandler;
function getUnitDataForEmail(unit) {
    const price = unit.unitRates?.["12"] || unit.price || 'N/A';
    const size = unit.sqft || 'N/A';
    const address = unit.building?.address || 'N/A';
    const bedrooms = unit.bedrooms || 'N/A';
    const bathrooms = unit.bathrooms || 'N/A';
    const neighborhood = unit.property?.name || 'N/A';
    const finish = unit.finish?.name || 'N/A';
    const details = unit.amenities?.map((amenity) => amenity.friendlyDescription).join(", ") || 'N/A';
    const availableDate = unit.availableDate ? new Date(unit.availableDate).toISOString().slice(0, 10) : 'N/A';
    const unitNumber = unit.unitNumber || 'N/A';
    const virtualTourUrl = unit.virtualTourUrl || 'N/A';
    const incentives = unit.incentives?.join(", ") || 'None';
    return `
  ${neighborhood} - ${address}, Unit ${unitNumber}
  Bedrooms: ${bedrooms}
  Bathrooms: ${bathrooms}
  Price: $${price}
  Finish: ${finish}
  Size: ${size} sqft
  Available Date: ${availableDate}
  Virtual Tour: ${virtualTourUrl}
  Incentives: ${incentives}
  Features: ${details}
  `;
}
//# sourceMappingURL=test.js.map