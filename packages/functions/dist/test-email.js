"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testEmailHandler = void 0;
// Test sending email with Gmail API
const testEmailHandler = async (req, res) => {
    try {
        console.log("Starting email test function...");
        // Gmail API key provided
        const apiKey = 'AIzaSyDfF7ZcDwXyJOHD4i-gKlL89JbDk2oG8Z4';
        // Recipient email from query parameter or default
        const to = req.query.to || 'amirdor@gmail.com';
        // Create a test email
        const emailContent = createTestEmail(to);
        // Try to send email with Gmail API using API key
        try {
            // Note: This approach with just API key won't work for sending emails
            // It's here to demonstrate the need for OAuth
            const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/send?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    raw: emailContent
                })
            });
            const responseData = await response.json();
            if (!response.ok) {
                console.error('Gmail API error:', responseData);
                return res.status(400).send({
                    message: 'Email sending failed - this is expected with just an API key',
                    error: responseData,
                    note: 'Gmail API requires OAuth2 authentication for sending emails, not just an API key.'
                });
            }
            return res.status(200).send({
                message: 'Email sent successfully',
                data: responseData
            });
        }
        catch (error) {
            console.error('Error calling Gmail API:', error);
            return res.status(500).send({
                message: 'Error calling Gmail API',
                error: error instanceof Error ? error.message : String(error),
                note: 'This is expected - Gmail API requires OAuth2 authentication for sending emails'
            });
        }
    }
    catch (error) {
        console.error('Email test failed:', error);
        res.status(500).send({
            error: 'Email test function failed',
            details: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.testEmailHandler = testEmailHandler;
function createTestEmail(to) {
    const emailData = `From: "Apartment Finder Test" <amirdor@gmail.com>\r\n` +
        `To: ${to}\r\n` +
        `Subject: Test Email from GCP Function\r\n\r\n` +
        `This is a test email from the GCP Function.\r\n\r\n` +
        `Time: ${new Date().toISOString()}\r\n` +
        `This is just a test to verify email functionality.\r\n`;
    // Convert to base64 URL safe encoding
    return Buffer.from(emailData).toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}
//# sourceMappingURL=test-email.js.map