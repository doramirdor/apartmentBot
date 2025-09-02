# Stuyvesant Town Apartment Finder

This Cloud Function scrapes Stuyvesant Town and Peter Cooper Village apartment listings, filters them by your criteria, and can send you email notifications with the results.

## Getting Started

This project includes several components to help you set up and use the Apartment Finder:

1. **Main Function**: The core functionality in `index.js` that fetches apartments and sends emails
2. **Email Testing**: A standalone script (`test-email.js`) to verify email functionality works
3. **Deployment Script**: Easy deployment to Google Cloud Functions (`deploy.sh`)
4. **Documentation**:
   - This README for general usage
   - [GMAIL_API_SETUP.md](./GMAIL_API_SETUP.md) for detailed Gmail API configuration
   - [TESTING-FEATURES.md](./TESTING-FEATURES.md) for comprehensive testing guide
   - Comments in the code and configuration files

### Quick Start Checklist

1. ☐ Clone the repository
2. ☐ Install dependencies: `npm install`
3. ☐ Configure email: Edit `email-config.sh` with your credentials
4. ☐ Test email functionality locally: `npm run test-email`
5. ☐ Deploy to Google Cloud: `./deploy.sh`
6. ☐ Set up a scheduled job (optional): Use Google Cloud Scheduler

## Features

- 🏢 Fetches available apartments from Stuyvesant Town and Peter Cooper Village
- 🔍 Filters by bedrooms, bathrooms, and other criteria 
- 📧 Sends formatted emails with apartment details and virtual tour links
- 🚀 Multiple email sending options (Test, SMTP, Gmail API)
- 🔄 Can be deployed as a standalone Google Cloud Function

## Quick Start

1. Make sure you have the [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) installed
2. Configure your email settings in `email-config.sh` (see below)
3. Run the deployment script:
   ```bash
   chmod +x deploy.sh
   ./deploy.sh
   ```
4. Test the deployed function:
   ```bash
   curl "https://your-function-url"
   ```

## Email Configuration

You have three options to send emails:

### 1. Test Email (No Real Emails Sent)

This method uses Ethereal Email, which captures emails without actually sending them. Perfect for testing!

```
curl "https://your-function-url?sendEmail=true&emailMethod=test&to=your-email@example.com"
```

The response will include a `previewUrl` where you can view the email content.

### 2. Gmail SMTP (Using App Password)

To configure:

1. Edit `email-config.sh` and set your Gmail address and App Password:
   ```bash
   export GMAIL_USER="your-email@gmail.com"
   export GMAIL_APP_PASSWORD="your-app-password"
   ```

2. To generate an App Password:
   - Enable 2-Step Verification on your Google Account
   - Go to https://myaccount.google.com/apppasswords
   - Create a new app password for "Mail" and "Other (Custom name)"

3. Test with:
   ```
   curl "https://your-function-url?sendEmail=true&emailMethod=smtp&to=recipient@example.com"
   ```

### 3. Gmail API (Using OAuth2)

To configure:

1. Create a project in Google Cloud Console
2. Enable the Gmail API and create OAuth credentials (Web application type)
3. Get a refresh token via [OAuth Playground](https://developers.google.com/oauthplayground/)
4. Update `email-config.sh` with your credentials:
   ```bash
   export GMAIL_CLIENT_ID="your-client-id"
   export GMAIL_CLIENT_SECRET="your-client-secret"
   export GMAIL_REFRESH_TOKEN="your-refresh-token"
   ```

5. Test with:
   ```
   curl "https://your-function-url?sendEmail=true&emailMethod=api&to=recipient@example.com"
   ```

For detailed instructions, see [GMAIL_API_SETUP.md](./GMAIL_API_SETUP.md)

## Testing Email Locally

Before deploying the function, you can test the email functionality locally using the provided test script:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up your email configuration:
   - Either source the `email-config.sh` file:
     ```bash
     source ./email-config.sh
     ```
   - Or create a `.env` file from the template:
     ```bash
     cp .env.example .env
     # Edit .env with your credentials
     ```

3. Run the test script:

   Test all email methods:
   ```bash
   npm run test-email
   ```

   Test specific email method:
   ```bash
   # Test only Ethereal Email (no real emails sent)
   npm run test-email:ethereal --email=your-email@example.com

   # Test only Gmail SMTP
   npm run test-email:smtp --email=your-email@example.com

   # Test only Gmail API
   npm run test-email:api --email=your-email@example.com
   ```

   The test script will:
   - Show detailed logs for each email method
   - Display success or failure status
   - For Ethereal Email, provide a preview URL to view the test email
   - For both Gmail methods, verify that real emails can be sent

## Function Parameters

You can customize the function behavior with URL parameters:

- `sendEmail=true` - Enable email sending
- `emailMethod=test|smtp|api` - Choose the email method
- `to=email@example.com` - Recipient email address

## Modifying Search Criteria

To change the apartment search criteria, edit `index.js` and update the URL parameters in the fetch request:

```javascript
const url = "https://pd-di.beamliving.com/api/units?Bedrooms=2-3&bathrooms=2&Flex=false&page=0&itemsOnPage=21&PropertyName=Stuyvesant+Town_Peter+Cooper+Village";
```

Common parameters:
- `Bedrooms`: Number of bedrooms (e.g., `2`, `2-3`)
- `bathrooms`: Number of bathrooms (e.g., `2`)
- `Flex`: Whether to include flex units (`true` or `false`)
- `page`: Page number for pagination (starting from 0)
- `itemsOnPage`: Number of items per page
- `PropertyName`: Property names to search (use underscore for multiple)

## Setting Up as a Cron Job

You can configure a Cloud Scheduler job to trigger this function periodically:

1. In Google Cloud Console, navigate to Cloud Scheduler
2. Create a new job with an HTTP target
3. Set the URL to your function URL with desired parameters
4. Configure the schedule (e.g., `0 */6 * * *` for every 6 hours)

## Deployment

The `deploy.sh` script handles deployment to Google Cloud Functions:

```bash
chmod +x deploy.sh
./deploy.sh
```

The script will:
1. Load email configuration from `email-config.sh`
2. Install dependencies
3. Deploy the function to Google Cloud
4. Provide testing instructions

## Files in this Package

- `index.js` - Main function code
- `package.json` - Dependencies
- `email-config.sh` - Email configuration
- `deploy.sh` - Deployment script
- `README.md` - This documentation
- `test-email.js` - Script for testing email functionality locally
- `.env.example` - Template for environment variables when testing locally

## Troubleshooting

- **SMTP Authentication Error**: Make sure your App Password is correct and 2-Step Verification is enabled
- **Gmail API Error**: Verify your OAuth credentials and refresh token are valid
- **Gmail API Refresh Token Expired**: Generate a new refresh token in OAuth Playground
- **Deployment Error**: Check your Google Cloud project has the necessary APIs enabled
- **No Apartments Found**: Verify the search criteria in the URL

## License

MIT 