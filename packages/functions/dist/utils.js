"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findNewApartments = findNewApartments;
const storage_1 = require("@google-cloud/storage");
const google_auth_library_1 = require("google-auth-library");
const googleapis_1 = require("googleapis");
const FILE_NAME = "data.json";
// Define the bucket name based on environment
const BUCKET = process.env.IS_LOCAL ? "stuy-data" : "stuy-data-prod";
const PROJECT_ID = process.env.GCP_PROJECT_ID || 'apartments-454516';
async function findNewApartments() {
    console.log("finding new units");
    // Check if this is a test to send all apartments (without price filter)
    const sendAllForTest = process.env.SEND_ALL_FOR_TEST === 'true';
    const url = sendAllForTest
        ? "https://pd-di.beamliving.com/api/units?Bedrooms=2&Flex=false&page=0&itemsOnPage=100&PropertyName=Stuyvesant+Town_Peter+Cooper+Village"
        : "https://pd-di.beamliving.com/api/units?Bedrooms=2&Flex=false&page=0&itemsOnPage=21&PropertyName=Stuyvesant+Town_Peter+Cooper+Village&PriceMin=0&PriceMax=5900";
    const result = await fetch(url, {
        headers: {
            accept: "application/json",
            "accept-language": "en-US,en;q=0.9",
            residentproperty: "ResidentProperty",
            "sec-ch-ua": '"Chromium";v="121", "Not A(Brand";v="99"',
            "sec-ch-ua-mobile": "?0",
            "sec-ch-ua-platform": '"macOS"',
            "sec-fetch-dest": "empty",
            "sec-fetch-mode": "cors",
            "sec-fetch-site": "same-site",
            Referer: "https://www.stuytown.com/",
            "Referrer-Policy": "strict-origin-when-cross-origin",
        },
        body: null,
        method: "GET",
    });
    const newData = (await result.json());
    // Filter by price to ensure max $5900 (API might not filter perfectly)
    // Skip price filter if this is a test to send all apartments
    if (!sendAllForTest) {
        const MAX_PRICE = 5900;
        if (newData.unitModels) {
            newData.unitModels = newData.unitModels.filter((unit) => {
                const price = unit.unitRates?.["12"] || unit.price || 0;
                return price <= MAX_PRICE;
            });
            newData.count = newData.unitModels.length;
        }
    }
    const previousData = (await readDataFromGCS(FILE_NAME));
    const newUnits = findNewUnits(previousData?.unitModels || [], newData.unitModels);
    // Check if this is a test request to send all apartments
    const testEmail = process.env.TEST_EMAIL || null;
    const sendAllForTest = process.env.SEND_ALL_FOR_TEST === 'true';
    if (sendAllForTest && newData.unitModels && newData.unitModels.length > 0) {
        // Send all apartments for testing
        const email = newData.unitModels.map(getUnitDataForEmail).join("\n----\n");
        const recipientEmail = testEmail || 'Dr.daganor@gmail.com';
        await sendEmail(`Test: All apartments found (${newData.unitModels.length} units)`, email, recipientEmail);
        return { status: `Test email sent with ${newData.unitModels.length} units`, data: email, recipient: recipientEmail };
    }
    const numNewUnits = newUnits.length;
    if (numNewUnits > 0) {
        const email = newUnits.map(getUnitDataForEmail).join("\n----\n");
        await sendEmail(`New units found: ${numNewUnits}`, email);
        await storeDataToGCS(newData);
        return { status: `New units found: ${numNewUnits}`, data: email };
    }
    else {
        console.log("No new units were found");
    }
    return { status: "Nothing new found", data: newData };
}
async function sendEmail(subject, data, recipientEmail) {
    try {
        // Get credentials from environment variables
        const gmailUser = process.env.GMAIL_USER || 'dor@get-zenith.com';
        const clientId = process.env.GMAIL_CLIENT_ID;
        const clientSecret = process.env.GMAIL_CLIENT_SECRET;
        const refreshToken = process.env.GMAIL_REFRESH_TOKEN;
        // Check if we have necessary credentials
        if (!clientId || !clientSecret || !refreshToken) {
            console.warn("Gmail API credentials not provided. Email sending will fail.");
            throw new Error("Gmail API credentials not configured. Please set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, and GMAIL_REFRESH_TOKEN environment variables.");
        }
        // Create OAuth2 client
        const oauth2Client = new google_auth_library_1.OAuth2Client(clientId, clientSecret, "https://developers.google.com/oauthplayground");
        oauth2Client.setCredentials({
            refresh_token: refreshToken
        });
        // Get a fresh access token
        const tokens = await oauth2Client.refreshAccessToken();
        const accessToken = tokens.credentials.access_token;
        // Create HTML version of the email with better formatting
        const htmlContent = `
    <h1>New Apartment Units Found</h1>
    <p>The following new units were found in Stuyvesant Town:</p>
    <pre style="white-space: pre-wrap; font-family: Arial, sans-serif;">${data}</pre>
    <p>Check <a href="https://www.stuytown.com/apartments">StuyTown website</a> for more details.</p>
    `;
        // Using the Gmail API
        const gmail = googleapis_1.google.gmail({
            version: 'v1',
            auth: oauth2Client
        });
        // Use provided recipient email or default to Dr.daganor@gmail.com
        const toEmail = recipientEmail || 'Dr.daganor@gmail.com';
        // Convert the email content to Base64 URL-safe string
        const rawEmail = Buffer.from(`From: "Stuy Apartment Finder" <${gmailUser}>\r\n` +
            `To: ${toEmail}\r\n` +
            `Subject: ${subject}\r\n` +
            `Content-Type: text/html; charset=utf-8\r\n\r\n` +
            `${htmlContent}`).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        // Send the email
        await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: rawEmail
            }
        });
        console.log('Email sent successfully via Gmail API');
    }
    catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
}
async function storeDataToGCS(data) {
    const storage = new storage_1.Storage();
    const bucket = storage.bucket(BUCKET);
    const file = bucket.file(FILE_NAME);
    try {
        await file.save(JSON.stringify(data), {
            contentType: 'application/json',
        });
        console.log(`Data successfully stored in ${BUCKET}/${FILE_NAME}`);
    }
    catch (error) {
        console.error('Error storing data to GCS:', error);
        throw error;
    }
}
function findNewUnits(previousData, newData) {
    const newUnits = newData.filter((unit) => {
        return !previousData.some((prevUnit) => prevUnit.unitSpk === unit.unitSpk);
    });
    return newUnits;
}
async function readDataFromGCS(key) {
    const storage = new storage_1.Storage();
    const bucket = storage.bucket(BUCKET);
    const file = bucket.file(key);
    try {
        const [exists] = await file.exists();
        if (!exists) {
            console.log(`Key ${key} not found in GCS`);
            return undefined;
        }
        const [content] = await file.download();
        return JSON.parse(content.toString());
    }
    catch (error) {
        console.error('Error reading data from GCS:', error);
        return undefined;
    }
}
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
    // Generate apartment URL for StuyTown website
    const apartmentUrl = unit.unitSpk
        ? `https://www.stuytown.com/nyc-apartments-for-rent/unit/?unitSpk=${unit.unitSpk}`
        : 'https://www.stuytown.com/apartments';
    return `
  ${neighborhood} - ${address}, Unit ${unitNumber}
  Bedrooms: ${bedrooms}
  Bathrooms: ${bathrooms}
  Price: $${price}
  Finish: ${finish}
  Size: ${size} sqft
  Available Date: ${availableDate}
  Apartment URL: ${apartmentUrl}
  Virtual Tour: ${virtualTourUrl}
  Incentives: ${incentives}
  Features: ${details}
  `;
}
//# sourceMappingURL=utils.js.map