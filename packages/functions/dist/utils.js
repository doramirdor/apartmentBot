import { Storage } from '@google-cloud/storage';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';
const FILE_NAME = "data.json";
// Define the bucket name based on environment
const BUCKET = process.env.IS_LOCAL ? "stuy-data" : "stuy-data-prod";
const PROJECT_ID = process.env.GCP_PROJECT_ID || 'apartments-454516';
export async function findNewApartments() {
    console.log("finding new units");
    const url = "https://pd-di.beamliving.com/api/units?Bedrooms=2-3&bathrooms=2&Flex=false&page=0&itemsOnPage=21&PropertyName=Stuyvesant+Town_Peter+Cooper+Village";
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
    const previousData = (await readDataFromGCS(FILE_NAME));
    const newUnits = findNewUnits((previousData === null || previousData === void 0 ? void 0 : previousData.unitModels) || [], newData.unitModels);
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
async function sendEmail(subject, data) {
    try {
        // Using GCP's serverless approach - sending email via HTTP call to Gmail API
        // This requires Gmail API to be enabled in your project
        const accessToken = await getAccessToken();
        const email = {
            raw: Buffer.from(`From: "Stuy Apartment Finder" <amirdor@gmail.com>\r\n` +
                `To: amirdor@gmail.com\r\n` +
                `Subject: ${subject}\r\n\r\n` +
                `${data}`).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
        };
        const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(email)
        });
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to send email: ${response.status} ${errorText}`);
        }
        console.log('Email sent successfully');
    }
    catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
}
// Helper function to get access token from GCP Secret Manager
async function getAccessToken() {
    var _a, _b;
    try {
        // For a production application, use GCP Secret Manager to store sensitive credentials
        const secretClient = new SecretManagerServiceClient();
        const name = `projects/${PROJECT_ID}/secrets/gmail-access-token/versions/latest`;
        const [version] = await secretClient.accessSecretVersion({ name });
        const accessToken = ((_b = (_a = version.payload) === null || _a === void 0 ? void 0 : _a.data) === null || _b === void 0 ? void 0 : _b.toString()) || '';
        if (!accessToken) {
            throw new Error('Access token not found in Secret Manager');
        }
        return accessToken;
    }
    catch (error) {
        console.error('Error retrieving access token:', error);
        throw new Error('Failed to get access token for email service');
    }
}
async function storeDataToGCS(data) {
    const storage = new Storage();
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
    const storage = new Storage();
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
//# sourceMappingURL=utils.js.map