import { Storage } from '@google-cloud/storage';
// Simple test function that doesn't use Secret Manager
export const testHandler = async (req, res) => {
    try {
        console.log("Starting test function...");
        // Log the environment for debugging
        console.log("Environment variables:");
        console.log(`- GCP_PROJECT_ID: ${process.env.GCP_PROJECT_ID || 'apartments-454516'}`);
        console.log(`- IS_LOCAL: ${process.env.IS_LOCAL || 'false'}`);
        // Test GCS access
        const storage = new Storage();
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
function getUnitDataForEmail(unit) {
    var _a, _b, _c, _d, _e, _f;
    const price = ((_a = unit.unitRates) === null || _a === void 0 ? void 0 : _a["12"]) || unit.price || 'N/A';
    const size = unit.sqft || 'N/A';
    const address = ((_b = unit.building) === null || _b === void 0 ? void 0 : _b.address) || 'N/A';
    const bedrooms = unit.bedrooms || 'N/A';
    const bathrooms = unit.bathrooms || 'N/A';
    const neighborhood = ((_c = unit.property) === null || _c === void 0 ? void 0 : _c.name) || 'N/A';
    const finish = ((_d = unit.finish) === null || _d === void 0 ? void 0 : _d.name) || 'N/A';
    const details = ((_e = unit.amenities) === null || _e === void 0 ? void 0 : _e.map((amenity) => amenity.friendlyDescription).join(", ")) || 'N/A';
    const availableDate = unit.availableDate ? new Date(unit.availableDate).toISOString().slice(0, 10) : 'N/A';
    const unitNumber = unit.unitNumber || 'N/A';
    const virtualTourUrl = unit.virtualTourUrl || 'N/A';
    const incentives = ((_f = unit.incentives) === null || _f === void 0 ? void 0 : _f.join(", ")) || 'None';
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