# Testing Features

This document outlines the testing capabilities available in the Apartment Finder application.

## Email Testing

The `test-email.js` script provides a convenient way to test all email functionality without deploying to the cloud. This is particularly useful to ensure your credentials are working correctly before deployment.

### Features

- Test all three email methods (Ethereal, SMTP, Gmail API)
- Detailed error reporting with troubleshooting hints
- Preview URLs for test emails
- Sample apartment data identical to real usage

### Usage

Basic testing:
```bash
npm run test-email
```

Testing specific email methods:
```bash
# Test Ethereal Email (no real emails sent)
npm run test-email:ethereal --email=your-email@example.com

# Test Gmail SMTP (using App Password)
npm run test-email:smtp --email=your-email@example.com

# Test Gmail API (using OAuth2)
npm run test-email:api --email=your-email@example.com
```

### Configuration

The test script reads credentials from:
1. Environment variables (if running via `source ./email-config.sh`)
2. `.env` file (if present)

You can create a `.env` file from the template:
```bash
cp .env.example .env
# Edit .env with your credentials
```

### Expected Results

#### Ethereal Email

This method should always work without any real credentials. It provides a preview URL where you can view the email without actually sending it.

Expected output:
```
Ethereal Email: ✓ SUCCESS
Preview URL: https://ethereal.email/message/...
```

#### Gmail SMTP

Requires:
- Valid Gmail address
- App Password from Google Account

Expected output with correct credentials:
```
Gmail SMTP: ✓ SUCCESS
```

#### Gmail API

Requires:
- Valid Gmail address
- OAuth Client ID
- OAuth Client Secret
- Valid Refresh Token

Expected output with correct credentials:
```
Gmail API: ✓ SUCCESS
```

## Function Testing

You can also test the deployed cloud function using curl:

```bash
# Test without sending email
curl https://your-function-url

# Test with Ethereal Email (provides preview URL, no real email sent)
curl "https://your-function-url?sendEmail=true&emailMethod=test&to=your-email@example.com"

# Test with Gmail SMTP
curl "https://your-function-url?sendEmail=true&emailMethod=smtp&to=your-email@example.com"

# Test with Gmail API
curl "https://your-function-url?sendEmail=true&emailMethod=api&to=your-email@example.com"
```

## Debugging Tips

1. **Authentication Errors**:
   - For SMTP: Make sure you've created an App Password, not using your regular password
   - For API: Verify your OAuth consent screen is configured correctly

2. **Invalid Token**:
   - If your refresh token stops working, generate a new one in OAuth Playground

3. **Missing Emails**:
   - Check spam folder
   - With Ethereal Email, remember to use the preview URL (no real email is sent)

4. **Deployment Issues**:
   - Check the logs in Google Cloud Console
   - Verify environment variables are correctly set during deployment 