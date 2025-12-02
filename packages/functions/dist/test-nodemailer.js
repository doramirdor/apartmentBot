"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testNodemailerHandler = void 0;
const nodemailer = require("nodemailer");
// Test sending email with Nodemailer
const testNodemailerHandler = async (req, res) => {
    try {
        console.log("Starting nodemailer test function...");
        // Recipient email from query parameter or default
        const to = req.query.to || 'amirdor@gmail.com';
        // Create a test SMTP transport
        // For testing purposes, we're using ethereal.email
        // This creates a temporary email account for testing
        const testAccount = await nodemailer.createTestAccount();
        console.log("Created test account:", testAccount.user);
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
            from: '"Apartment Finder Test" <test@example.com>',
            to: to,
            subject: "Test Email from Nodemailer",
            text: `This is a test email from the GCP Function using Nodemailer.
      
Time: ${new Date().toISOString()}
      
This is just a test to verify email functionality.`,
            html: `<p>This is a test email from the GCP Function using Nodemailer.</p>
      <p><strong>Time:</strong> ${new Date().toISOString()}</p>
      <p>This is just a test to verify email functionality.</p>`
        });
        console.log("Message sent: %s", info.messageId);
        // Preview URL (only works with Ethereal email)
        console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
        // Return success
        res.status(200).send({
            message: 'Test email sent successfully',
            messageId: info.messageId,
            previewUrl: nodemailer.getTestMessageUrl(info),
            note: "This email was sent to a test inbox. Check the preview URL to view it."
        });
    }
    catch (error) {
        console.error('Nodemailer test failed:', error);
        res.status(500).send({
            error: 'Nodemailer test function failed',
            details: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.testNodemailerHandler = testNodemailerHandler;
//# sourceMappingURL=test-nodemailer.js.map