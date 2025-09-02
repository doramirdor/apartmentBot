# Setting Up Gmail API Credentials

This guide will walk you through the process of obtaining Gmail API credentials for use with the Apartment Finder application.

## Why Use the Gmail API?

The Gmail API offers several advantages over SMTP:
- More secure (no need to store passwords)
- Less likely to be blocked by Gmail
- Higher sending limits
- Better audit trail

## Prerequisites

1. Google Account with Gmail
2. Google Cloud account (free to create)

## Step 1: Create a Google Cloud Project

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Click on the project dropdown at the top of the page and select "New Project"
3. Enter a name for your project (e.g., "Apartment Finder")
4. Click "Create"
5. Once created, make sure your new project is selected in the dropdown

## Step 2: Enable the Gmail API

1. In the Google Cloud Console, go to the navigation menu (☰) and select "APIs & Services" > "Library"
2. Search for "Gmail API"
3. Click on the Gmail API result
4. Click "Enable"

## Step 3: Configure the OAuth Consent Screen

1. In the Google Cloud Console, go to "APIs & Services" > "OAuth consent screen"
2. For "User Type," select "External" (unless you have a Google Workspace account)
3. Click "Create"
4. Fill in the required fields:
   - App name: "Apartment Finder"
   - User support email: Your email address
   - Developer contact information: Your email address
5. Click "Save and Continue"
6. On the "Scopes" page, click "Add or Remove Scopes"
7. Add the following scopes:
   - `https://www.googleapis.com/auth/gmail.send` (allows sending emails)
8. Click "Save and Continue"
9. On the "Test users" page, click "Add Users" and add your Gmail address
10. Click "Save and Continue"
11. Review your settings and click "Back to Dashboard"

## Step 4: Create OAuth Credentials

1. In the Google Cloud Console, go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. For "Application type," select "Web application"
4. Give it a name (e.g., "Apartment Finder Client")
5. Under "Authorized redirect URIs," add `https://developers.google.com/oauthplayground`
6. Click "Create"
7. A popup will show your client ID and client secret. Copy these values for later use
8. If you need to access these values later, you can return to the "Credentials" page

## Step 5: Get a Refresh Token

1. Go to the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
2. Click the settings icon (⚙️) in the top right corner
3. Check the box for "Use your own OAuth credentials"
4. Enter your client ID and client secret from Step 4
5. Close the settings dialog
6. In the left panel, scroll down and find "Gmail API v1" and expand it
7. Select `https://www.googleapis.com/auth/gmail.send`
8. Click "Authorize APIs"
9. Login with your Google account when prompted
10. Click "Continue" when shown the permissions screen
11. On the next screen, click "Exchange authorization code for tokens"
12. Look for "refresh_token" in the response. This is your refresh token

## Step 6: Update Your Configuration

1. Open `email-config.sh` in the project folder
2. Update the following values:
   ```bash
   export GMAIL_USER="your-gmail-address@gmail.com"
   export GMAIL_CLIENT_ID="your-client-id"
   export GMAIL_CLIENT_SECRET="your-client-secret"
   export GMAIL_REFRESH_TOKEN="your-refresh-token"
   ```
3. Save the file

## Step 7: Test the Gmail API

Run the email testing script:

```bash
npm run test-email:api --email=your-email@example.com
```

If successful, you'll see a confirmation message and the email will be sent to your address.

## Troubleshooting

### "Invalid Grant" Error

If you get an "invalid_grant" error, your refresh token may have expired. Refresh tokens can expire if:
- They haven't been used for 6 months
- The user revoked access
- The user changed their password
- You've exceeded the maximum number of refresh tokens

Solution: Go back to the OAuth Playground and generate a new refresh token.

### "Access Not Configured" Error

This means the Gmail API is not properly enabled for your project.

Solution: Go to the API Library in Google Cloud Console and ensure the Gmail API is enabled.

### "Quota Exceeded" Error

You might have hit the API usage limits.

Solution: Check your [Google Cloud Console](https://console.cloud.google.com/apis/dashboard) for usage statistics and consider requesting a quota increase if needed.

## Security Notes

- Keep your client ID, client secret, and refresh token secure
- Do not commit these values to public repositories
- Consider using environment variables or a secure secrets manager for production use
- Refresh tokens do not expire unless revoked, but it's good practice to refresh them periodically 