// Standalone function for GCP Functions
// No dependencies on the rest of the project

const fetch = require('node-fetch');
const nodemailer = require('nodemailer');
const { google } = require('googleapis');
const OAuth2 = google.auth.OAuth2;
const { Storage } = require('@google-cloud/storage');

// Constants
const FILE_NAME = "apartment-data.json";
const BUCKET_NAME = process.env.BUCKET_NAME || "stuy-data-prod";

// Direct test handler
exports.apartmentTestHandler = async (req, res) => {
  try {
    console.log("Starting apartment test function...");
    
    // Get email recipient from query parameter or use default
    const to = req.query.to || 'andrabohm@gmail.com,Teri.birch@gmail.com';
    
    // Fetch apartment data directly
    const url =
      "https://pd-di.beamliving.com/api/units?Bedrooms=2-3&bathrooms=2&Flex=false&page=0&itemsOnPage=21&PropertyName=Stuyvesant+Town_Peter+Cooper+Village&PriceMin=3500&PriceMax=8000";
    
    console.log("Fetching data from URL:", url);
    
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
      method: "GET",
    });
    
    // Parse the response
    const data = await result.json();
    console.log(`Found ${data.unitModels?.length || 0} apartment units`);
    
    // Retrieve previous data from Google Cloud Storage
    let previousData = await readDataFromGCS(FILE_NAME);
    
    // Store current data in Google Cloud Storage (always save the latest data)
    await storeDataToGCS(data);
    
    // Compare current data with previous data to find new units
    let newUnits = [];
    if (previousData && previousData.unitModels) {
      newUnits = findNewUnits(previousData.unitModels, data.unitModels || []);
      console.log(`Found ${newUnits.length} new apartment units`);
    } else {
      console.log("No previous data found. Treating all units as new for first run.");
      newUnits = data.unitModels || [];
    }
    
    // Send email with new apartment data if requested AND if new units found
    let emailResult = null;
    if (req.query.sendEmail === 'true' && newUnits.length > 0) {
      // Determine which email provider to use
      const emailMethod = req.query.emailMethod || 'test'; // Options: 'test', 'smtp', 'api'
      emailResult = await sendApartmentEmail(to, newUnits, emailMethod, true);
    } else if (req.query.sendEmail === 'true') {
      console.log("No new units found - skipping email notification");
      emailResult = {
        success: true,
        method: 'skipped',
        message: 'No new units found - email notification skipped'
      };
    }
    
    // Return the result
    res.status(200).send({
      message: 'Apartment data fetch successful',
      totalUnits: data.unitModels?.length || 0,
      newUnits: newUnits.length,
      emailSent: emailResult,
      time: new Date().toISOString()
    });
  } catch (error) {
    console.error('Apartment test failed:', error);
    res.status(500).send({
      error: 'Apartment test function failed',
      details: error.message || String(error)
    });
  }
};

// Find new units by comparing previous data with current data
function findNewUnits(previousUnits, currentUnits) {
  return currentUnits.filter(currentUnit => {
    return !previousUnits.some(prevUnit => prevUnit.unitSpk === currentUnit.unitSpk);
  });
}

// Read data from Google Cloud Storage
async function readDataFromGCS(key) {
  const storage = new Storage();
  const bucket = storage.bucket(BUCKET_NAME);
  const file = bucket.file(key);
  
  try {
    const [exists] = await file.exists();
    if (!exists) {
      console.log(`File ${key} not found in bucket ${BUCKET_NAME}`);
      return undefined;
    }
    
    const [content] = await file.download();
    console.log(`Successfully read data from ${BUCKET_NAME}/${key}`);
    return JSON.parse(content.toString());
  } catch (error) {
    console.error('Error reading data from GCS:', error);
    return undefined;
  }
}

// Store data to Google Cloud Storage
async function storeDataToGCS(data) {
  const storage = new Storage();
  const bucket = storage.bucket(BUCKET_NAME);
  const file = bucket.file(FILE_NAME);
  
  try {
    await file.save(JSON.stringify(data), {
      contentType: 'application/json',
    });
    console.log(`Data successfully stored in ${BUCKET_NAME}/${FILE_NAME}`);
  } catch (error) {
    console.error('Error storing data to GCS:', error);
    throw error;
  }
}

async function sendApartmentEmail(to, apartments, emailMethod = 'test', onlyNewUnits = false) {
  try {
    console.log(`Sending apartment data to ${to} using method: ${emailMethod}...`);
    
    // Prepare email content
    const unitsDescription = onlyNewUnits ? 'NEW' : 'matching your criteria';
    const formattedApartments = apartments.map(apt => formatApartmentData(apt)).join('\n\n---\n\n');
    
    const htmlContent = `<h1>Found ${apartments.length} ${unitsDescription} apartments!</h1>
                         <p>Here are the details:</p>
                         ${apartments.map(apt => formatApartmentHtml(apt)).join('<hr>')}
                         <p>Generated at: ${new Date().toISOString()}</p>`;
    
    const textContent = `Found ${apartments.length} ${unitsDescription} apartments.\n\nHere are the details:\n\n${formattedApartments}`;
    const subject = `${apartments.length} NEW Apartments Found in Stuyvesant Town`;
    
    if (emailMethod === 'test') {
      // Use Ethereal Test Account (no real emails sent)
      return await sendWithTestAccount(to, subject, textContent, htmlContent);
    } else if (emailMethod === 'api') {
      // Use Gmail API
      return await sendWithGmailAPI(to, subject, textContent, htmlContent);
    } else {
      // Use SMTP (default fallback)
      return await sendWithSmtp(to, subject, textContent, htmlContent);
    }
  } catch (error) {
    console.error("Error sending email:", error);
    return {
      success: false,
      error: error.message,
      stack: error.stack
    };
  }
}

async function sendWithTestAccount(to, subject, textContent, htmlContent) {
  try {
    console.log("Using Ethereal Email test account...");
    const testAccount = await nodemailer.createTestAccount();
    console.log("Created test email account:", testAccount.user);
    
    // Create a transporter using the test account
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    
    // Send email
    const info = await transporter.sendMail({
      from: '"Apartment Finder (Test)" <test@example.com>',
      to: to,
      subject: subject,
      text: textContent,
      html: htmlContent
    });
    
    console.log("Test email sent successfully:", info.messageId);
    
    // Return success with preview URL
    return {
      success: true,
      method: 'test',
      messageId: info.messageId,
      envelope: info.envelope,
      recipient: to,
      testAccountUser: testAccount.user,
      previewUrl: nodemailer.getTestMessageUrl(info),
      note: "This email was sent to a test inbox. Check the previewUrl to view it."
    };
  } catch (error) {
    throw error;
  }
}

async function sendWithSmtp(to, subject, textContent, htmlContent) {
  try {
    console.log("Using Gmail SMTP server...");
    const gmailUser = process.env.GMAIL_USER || 'dor@get-zenith.com';
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
    
    // Check if we have necessary credentials
    if (!gmailAppPassword) {
      console.warn("Gmail app password not provided. Email sending will be simulated.");
      return {
        success: false,
        method: 'smtp',
        error: "Gmail app password not configured. Please set GMAIL_APP_PASSWORD environment variable.",
        note: "To use Gmail SMTP, you need to create an App Password in your Google Account security settings."
      };
    }
    
    console.log(`Using SMTP credentials for: ${gmailUser}`);
    
    // Create a transporter using Gmail SMTP
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true, // use SSL
      auth: {
        user: gmailUser,
        pass: gmailAppPassword
      },
      logger: true, // Log to console
      debug: true // Include debug information
    });
    
    // Send email
    const info = await transporter.sendMail({
      from: `"Apartment Finder" <${gmailUser}>`,
      to: to,
      subject: subject,
      text: textContent,
      html: htmlContent
    });
    
    console.log("Email sent successfully via SMTP:", info.messageId);
    
    // Return success information
    return {
      success: true,
      method: 'smtp',
      messageId: info.messageId,
      envelope: info.envelope,
      recipient: to,
      provider: 'Gmail',
      user: gmailUser
    };
  } catch (error) {
    throw error;
  }
}

async function sendWithGmailAPI(to, subject, textContent, htmlContent) {
  try {
    console.log("Using Gmail API...");
    
    // Get credentials from environment variables
    const clientId = process.env.GMAIL_CLIENT_ID;
    const clientSecret = process.env.GMAIL_CLIENT_SECRET;
    const refreshToken = process.env.GMAIL_REFRESH_TOKEN;
    const gmailUser = process.env.GMAIL_USER || 'andrabohm@gmail.com';
    
    // Check if we have necessary credentials
    if (!clientId || !clientSecret || !refreshToken) {
      console.warn("Gmail API credentials not provided. Email sending will be simulated.");
      return {
        success: false,
        method: 'api',
        error: "Gmail API credentials not configured. Please set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, and GMAIL_REFRESH_TOKEN environment variables.",
        note: "To use Gmail API, you need to create a project in Google Cloud Console and enable the Gmail API."
      };
    }
    
    // Create OAuth2 client
    const oauth2Client = new OAuth2(
      clientId,
      clientSecret,
      "https://developers.google.com/oauthplayground"
    );
    
    oauth2Client.setCredentials({
      refresh_token: refreshToken
    });
    
    try {
      // Get a fresh access token
      const tokens = await oauth2Client.refreshAccessToken();
      const accessToken = tokens.credentials.access_token;
      
      // Create a transporter with OAuth2
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          type: 'OAuth2',
          user: gmailUser,
          clientId: clientId,
          clientSecret: clientSecret,
          refreshToken: refreshToken,
          accessToken: accessToken
        }
      });
      
      // Send email
      const info = await transporter.sendMail({
        from: `"Apartment Finder" <${gmailUser}>`,
        to: to,
        subject: subject,
        text: textContent,
        html: htmlContent
      });
      
      console.log("Email sent successfully via Gmail API:", info.messageId);
      
      // Return success information
      return {
        success: true,
        method: 'api',
        messageId: info.messageId,
        envelope: info.envelope,
        recipient: to,
        provider: 'Gmail API',
        user: gmailUser
      };
    } catch (tokenError) {
      console.error("Error refreshing access token:", tokenError);
      throw new Error(`Error with OAuth2 authentication: ${tokenError.message}`);
    }
  } catch (error) {
    throw error;
  }
}

function formatApartmentData(unit) {
  if (!unit) return null;
  
  const price = unit.unitRates?.["12"] || unit.price || 'N/A';
  const size = unit.sqft || 'N/A';
  const address = unit.building?.address || 'N/A';
  const bedrooms = unit.bedrooms || 'N/A';
  const bathrooms = unit.bathrooms || 'N/A';
  const neighborhood = unit.property?.name || 'N/A';
  const finish = unit.finish?.name || 'N/A';
  const details = unit.amenities?.map(amenity => amenity.friendlyDescription).join(", ") || 'N/A';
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

function formatApartmentHtml(unit) {
  if (!unit) return '';
  
  const price = unit.unitRates?.["12"] || unit.price || 'N/A';
  const size = unit.sqft || 'N/A';
  const address = unit.building?.address || 'N/A';
  const bedrooms = unit.bedrooms || 'N/A';
  const bathrooms = unit.bathrooms || 'N/A';
  const neighborhood = unit.property?.name || 'N/A';
  const finish = unit.finish?.name || 'N/A';
  const details = unit.amenities?.map(amenity => amenity.friendlyDescription).join(", ") || 'N/A';
  const availableDate = unit.availableDate ? new Date(unit.availableDate).toISOString().slice(0, 10) : 'N/A';
  const unitNumber = unit.unitNumber || 'N/A';
  const virtualTourUrl = unit.virtualTourUrl || 'None';
  const incentives = unit.incentives?.join(", ") || 'None';
  
  return `
  <div style="font-family: Arial, sans-serif; margin-bottom: 20px;">
    <h2>${neighborhood} - ${address}, Unit ${unitNumber}</h2>
    <p><strong>Price:</strong> $${price}</p>
    <p><strong>Size:</strong> ${size} sqft</p>
    <p><strong>Bedrooms:</strong> ${bedrooms} | <strong>Bathrooms:</strong> ${bathrooms}</p>
    <p><strong>Finish:</strong> ${finish}</p>
    <p><strong>Available Date:</strong> ${availableDate}</p>
    <p><strong>Incentives:</strong> ${incentives}</p>
    <p><strong>Features:</strong> ${details}</p>
    ${virtualTourUrl !== 'None' ? `<p><a href="${virtualTourUrl}" target="_blank">View Virtual Tour</a></p>` : ''}
  </div>
  `;
} 