/**
 * Email Testing Script for Apartment Finder
 * 
 * This script tests email functionality without deploying to cloud functions.
 * It can test all three email methods: test, smtp, and api
 */

const nodemailer = require('nodemailer');
const { google } = require('googleapis');
const OAuth2 = google.auth.OAuth2;
require('dotenv').config(); // Load environment from .env file if present

// Sample apartment data for testing
const sampleApartment = {
  unitNumber: "09-G",
  bedrooms: 2,
  bathrooms: 2,
  price: 7555,
  sqft: 1211,
  property: { name: "Peter Cooper Village" },
  building: { address: "530 EAST 23RD STREET" },
  availableDate: "2024-10-01T00:00:00Z",
  finish: { name: "Modern" },
  virtualTourUrl: "https://my.matterport.com/show/?m=8h3GqasqW4A",
  incentives: ["Free WiFi & Cable for 1 YR (a $2,045 value)"],
  amenities: [
    { friendlyDescription: "East River view" },
    { friendlyDescription: "9th floor" },
    { friendlyDescription: "PS40 School District" },
    { friendlyDescription: "Empire State Building views" }
  ],
  unitRates: { "12": 7555 }
};

// Format apartment data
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

// Format apartment for HTML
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

// Test using Ethereal Email
async function testWithEtherealEmail(recipientEmail) {
  console.log("\n===== TESTING ETHEREAL EMAIL (NO REAL EMAILS SENT) =====");
  console.log("Creating test account...");
  
  try {
    const testAccount = await nodemailer.createTestAccount();
    console.log(`Test account created: ${testAccount.user}`);
    
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    
    // Prepare email content
    const formattedApartment = formatApartmentData(sampleApartment);
    const htmlContent = `
      <h1>Apartment Test Email</h1>
      <p>This is a test email from the Apartment Finder application.</p>
      <h2>Sample Apartment:</h2>
      ${formatApartmentHtml(sampleApartment)}
      <p>Test completed at: ${new Date().toISOString()}</p>
    `;
    
    const info = await transporter.sendMail({
      from: '"Apartment Finder (Test)" <test@example.com>',
      to: recipientEmail,
      subject: "Test Email from Apartment Finder",
      text: `Apartment Test Email\n\nThis is a test email from the Apartment Finder application.\n\nSample Apartment:\n${formattedApartment}\n\nTest completed at: ${new Date().toISOString()}`,
      html: htmlContent
    });
    
    console.log("✓ Test email sent successfully!");
    console.log(`Message ID: ${info.messageId}`);
    console.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    console.log("Open the preview URL in your browser to view the test email");
    
    return {
      success: true,
      method: 'test',
      previewUrl: nodemailer.getTestMessageUrl(info)
    };
  } catch (error) {
    console.error("✗ Error sending test email:", error);
    return {
      success: false,
      method: 'test',
      error: error.message
    };
  }
}

// Test using Gmail SMTP
async function testWithGmailSmtp(recipientEmail) {
  console.log("\n===== TESTING GMAIL SMTP =====");
  
  // Get credentials from .env file or environment variables
  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
  
  if (!gmailUser || !gmailAppPassword) {
    console.error("✗ Gmail SMTP not configured. Make sure GMAIL_USER and GMAIL_APP_PASSWORD are set.");
    console.log("Run 'source ./email-config.sh' to load these variables or create a .env file.");
    return {
      success: false,
      method: 'smtp',
      error: "Missing credentials. Set GMAIL_USER and GMAIL_APP_PASSWORD."
    };
  }
  
  try {
    console.log(`Using SMTP credentials for: ${gmailUser}`);
    
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: gmailUser,
        pass: gmailAppPassword
      }
    });
    
    // Prepare email content
    const formattedApartment = formatApartmentData(sampleApartment);
    const htmlContent = `
      <h1>SMTP Test Email</h1>
      <p>This is a test email from the Apartment Finder application using Gmail SMTP.</p>
      <h2>Sample Apartment:</h2>
      ${formatApartmentHtml(sampleApartment)}
      <p>Test completed at: ${new Date().toISOString()}</p>
    `;
    
    const info = await transporter.sendMail({
      from: `"Apartment Finder" <${gmailUser}>`,
      to: recipientEmail,
      subject: "SMTP Test Email from Apartment Finder",
      text: `SMTP Test Email\n\nThis is a test email from the Apartment Finder application using Gmail SMTP.\n\nSample Apartment:\n${formattedApartment}\n\nTest completed at: ${new Date().toISOString()}`,
      html: htmlContent
    });
    
    console.log("✓ SMTP Email sent successfully!");
    console.log(`Message ID: ${info.messageId}`);
    
    return {
      success: true,
      method: 'smtp',
      messageId: info.messageId
    };
  } catch (error) {
    console.error("✗ Error sending SMTP email:", error);
    return {
      success: false,
      method: 'smtp',
      error: error.message
    };
  }
}

// Test using Gmail API
async function testWithGmailApi(recipientEmail) {
  console.log("\n===== TESTING GMAIL API =====");
  
  // Get credentials from .env file or environment variables
  const gmailUser = process.env.GMAIL_USER;
  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN;
  
  if (!gmailUser || !clientId || !clientSecret || !refreshToken) {
    console.error("✗ Gmail API not configured. Make sure GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, and GMAIL_REFRESH_TOKEN are set.");
    console.log("Run 'source ./email-config.sh' to load these variables or create a .env file.");
    return {
      success: false,
      method: 'api',
      error: "Missing credentials. Set all required Gmail API environment variables."
    };
  }
  
  try {
    console.log(`Using Gmail API for: ${gmailUser}`);
    console.log("Creating OAuth2 client...");
    
    const oauth2Client = new OAuth2(
      clientId,
      clientSecret,
      "https://developers.google.com/oauthplayground"
    );
    
    oauth2Client.setCredentials({
      refresh_token: refreshToken
    });
    
    console.log("Getting fresh access token...");
    const tokens = await oauth2Client.refreshAccessToken();
    const accessToken = tokens.credentials.access_token;
    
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
    
    // Prepare email content
    const formattedApartment = formatApartmentData(sampleApartment);
    const htmlContent = `
      <h1>Gmail API Test Email</h1>
      <p>This is a test email from the Apartment Finder application using the Gmail API.</p>
      <h2>Sample Apartment:</h2>
      ${formatApartmentHtml(sampleApartment)}
      <p>Test completed at: ${new Date().toISOString()}</p>
    `;
    
    const info = await transporter.sendMail({
      from: `"Apartment Finder" <${gmailUser}>`,
      to: recipientEmail,
      subject: "Gmail API Test Email from Apartment Finder",
      text: `Gmail API Test Email\n\nThis is a test email from the Apartment Finder application using the Gmail API.\n\nSample Apartment:\n${formattedApartment}\n\nTest completed at: ${new Date().toISOString()}`,
      html: htmlContent
    });
    
    console.log("✓ Gmail API Email sent successfully!");
    console.log(`Message ID: ${info.messageId}`);
    
    return {
      success: true,
      method: 'api',
      messageId: info.messageId
    };
  } catch (error) {
    console.error("✗ Error sending Gmail API email:", error);
    if (error.message.includes('invalid_grant')) {
      console.log("💡 HINT: Your refresh token might be expired or invalid. Generate a new one in the OAuth Playground.");
    }
    return {
      success: false,
      method: 'api',
      error: error.message
    };
  }
}

// Main test function
async function runTests() {
  console.log("==================================================");
  console.log("          APARTMENT FINDER EMAIL TESTER           ");
  console.log("==================================================");
  
  // Get recipient email from command line arguments or use default
  // Check if any arguments were passed
  const args = process.argv.slice(2);
  let recipientEmail = process.env.TEST_RECIPIENT_EMAIL || 'your-email@example.com';
  let testMethod = 'all';
  
  if (args.length >= 1) {
    recipientEmail = args[0];
  }
  
  if (args.length >= 2) {
    testMethod = args[1];
  }
  
  console.log(`Testing email delivery to: ${recipientEmail}`);
  console.log(`Test method: ${testMethod === 'all' ? 'ALL METHODS' : testMethod.toUpperCase()}`);
  
  const results = {
    ethereal: null,
    smtp: null,
    api: null
  };
  
  // Run the tests based on specified method
  if (testMethod === 'all' || testMethod === 'test') {
    results.ethereal = await testWithEtherealEmail(recipientEmail);
  }
  
  if (testMethod === 'all' || testMethod === 'smtp') {
    results.smtp = await testWithGmailSmtp(recipientEmail);
  }
  
  if (testMethod === 'all' || testMethod === 'api') {
    results.api = await testWithGmailApi(recipientEmail);
  }
  
  // Print summary
  console.log("\n==================================================");
  console.log("                  TEST SUMMARY                    ");
  console.log("==================================================");
  
  if (results.ethereal) {
    console.log(`Ethereal Email: ${results.ethereal.success ? '✓ SUCCESS' : '✗ FAILED'}`);
    if (results.ethereal.success) {
      console.log(`Preview URL: ${results.ethereal.previewUrl}`);
    } else {
      console.log(`Error: ${results.ethereal.error}`);
    }
  }
  
  if (results.smtp) {
    console.log(`Gmail SMTP: ${results.smtp.success ? '✓ SUCCESS' : '✗ FAILED'}`);
    if (!results.smtp.success) {
      console.log(`Error: ${results.smtp.error}`);
    }
  }
  
  if (results.api) {
    console.log(`Gmail API: ${results.api.success ? '✓ SUCCESS' : '✗ FAILED'}`);
    if (!results.api.success) {
      console.log(`Error: ${results.api.error}`);
    }
  }
  
  console.log("\n==================================================");
}

// Run the tests
runTests().catch(console.error); 