#!/bin/bash

# -------------------------------------
# Deployment script for Stuyvesant Town apartment function - Teri instance
# -------------------------------------

# Parameters
PROJECT_ID="apartments-454516"
REGION="us-central1"
FUNCTION_NAME="stuy-apartments-teri"

# Set the project
gcloud config set project $PROJECT_ID

# Check if email-config.sh exists and source it
if [ -f "./email-config.sh" ]; then
    echo "Loading email configuration from email-config.sh..."
    source ./email-config.sh
    # Validate GMAIL_APP_PASSWORD
    if [ "$GMAIL_APP_PASSWORD" == "YOUR_APP_PASSWORD_HERE" ]; then
        echo "⚠️  WARNING: You're using the default Gmail App Password placeholder."
        echo "    Please edit email-config.sh and set your actual Gmail App Password."
        read -p "    Do you want to continue anyway? (y/n): " continue_deploy
        if [[ ! "$continue_deploy" =~ ^[Yy]$ ]]; then
            echo "Deployment canceled. Please update your credentials and try again."
            exit 1
        fi
    fi
else
    echo "⚠️  WARNING: email-config.sh not found, creating template..."
    cat > email-config.sh << 'EOL'
#!/bin/bash

# Email settings for the apartment finder
# ---------------------------------------
# This script sets environment variables for email configuration

# Basic Gmail user settings (for SMTP method)
export GMAIL_USER="your-email@gmail.com"
# APP PASSWORD NEEDS TO BE SET BY USER
# Note: This is NOT your regular Gmail password!
# You need to enable 2-Step Verification and create an App Password
# See: https://support.google.com/accounts/answer/185833
export GMAIL_APP_PASSWORD="YOUR_APP_PASSWORD_HERE"  # Replace with your actual App Password

# Gmail API settings (for API method)
# To get these credentials:
# 1. Create a project in Google Cloud Console: https://console.cloud.google.com
# 2. Enable the Gmail API
# 3. Create OAuth 2.0 Client IDs (Web application type)
# 4. Get the refresh token via OAuth Playground: https://developers.google.com/oauthplayground
export GMAIL_CLIENT_ID=""
export GMAIL_CLIENT_SECRET=""
export GMAIL_REFRESH_TOKEN=""

echo "Email configuration loaded for user: $GMAIL_USER"
echo "To use Gmail SMTP: Set up an App Password in your Google Account"
echo "To use Gmail API: Set up OAuth2 credentials in Google Cloud Console"
EOL
    chmod +x email-config.sh
    echo "Created email-config.sh template. Please edit it with your email credentials."
    read -p "Do you want to continue with deployment using test email mode only? (y/n): " continue_deploy
    if [[ ! "$continue_deploy" =~ ^[Yy]$ ]]; then
        echo "Deployment canceled. Please update your credentials and try again."
        exit 1
    fi
    source ./email-config.sh
fi

# Check if either SMTP or API method is configured
smtp_configured=false
api_configured=false

if [ -n "$GMAIL_APP_PASSWORD" ] && [ "$GMAIL_APP_PASSWORD" != "YOUR_APP_PASSWORD_HERE" ]; then
    smtp_configured=true
fi

if [ -n "$GMAIL_CLIENT_ID" ] && [ -n "$GMAIL_CLIENT_SECRET" ] && [ -n "$GMAIL_REFRESH_TOKEN" ]; then
    api_configured=true
fi

echo ""
echo "==================== EMAIL CONFIGURATION STATUS ===================="
if [ "$smtp_configured" = true ]; then
    echo "✓ Gmail SMTP is configured with user: $GMAIL_USER"
else
    echo "⚠️ Gmail SMTP is NOT configured. To enable it:"
    echo "1. Edit email-config.sh and set your Gmail address and App Password"
    echo "2. Create an App Password in your Google Account security settings"
    echo "   (requires 2-Step Verification to be enabled)"
fi

if [ "$api_configured" = true ]; then
    echo "✓ Gmail API is configured with client ID: $GMAIL_CLIENT_ID"
else
    echo "⚠️ Gmail API is NOT configured. To enable it:"
    echo "1. Create a project in Google Cloud Console"
    echo "2. Enable the Gmail API and create OAuth credentials"
    echo "3. Generate a refresh token using OAuth Playground"
    echo "4. Update email-config.sh with your credentials"
fi
echo "=================================================================="
echo ""

if [ "$smtp_configured" = false ] && [ "$api_configured" = false ]; then
    echo "Neither SMTP nor API email method is fully configured."
    echo "You can continue deployment, but only the test email method will work (no real emails sent)."
    read -p "Continue with deployment? (y/n): " continue_deploy
    if [[ ! "$continue_deploy" =~ ^[Yy]$ ]]; then
        echo "Deployment canceled. Please update your credentials and try again."
        exit 1
    fi
fi

# Install dependencies
echo "Installing production dependencies..."
npm install --production

# Deploy the function
echo "Deploying function $FUNCTION_NAME to $REGION..."
gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=apartmentTestHandler \
  --source=. \
  --allow-unauthenticated \
  --timeout=60s \
  --set-env-vars="GMAIL_USER=$GMAIL_USER,GMAIL_APP_PASSWORD=$GMAIL_APP_PASSWORD,GMAIL_CLIENT_ID=$GMAIL_CLIENT_ID,GMAIL_CLIENT_SECRET=$GMAIL_CLIENT_SECRET,GMAIL_REFRESH_TOKEN=$GMAIL_REFRESH_TOKEN"

# Get the deployed function URL
URL=$(gcloud functions describe $FUNCTION_NAME --region=$REGION --format="value(serviceConfig.uri)")

echo "Function deployed successfully!"
echo "Function URL: $URL"

# Output instructions for testing
echo ""
echo "==================== HOW TO TEST THE FUNCTION ===================="
echo "1. Test without email (just fetching apartments):"
echo "   curl $URL"
echo ""
echo "2. Test with TEST EMAIL (safe, no real emails sent):"
echo "   curl \"$URL?sendEmail=true&emailMethod=test&to=andrabohm@gmail.com,Teri.birch@gmail.com\""
echo "   * This uses Ethereal Email which captures emails without sending them"
echo "   * Check the response for a previewUrl to view the email content"
echo ""
echo "3. Test with Gmail SMTP (sends real email using App Password):"
echo "   curl \"$URL?sendEmail=true&emailMethod=smtp&to=andrabohm@gmail.com,Teri.birch@gmail.com\""
echo ""
if [ "$api_configured" = true ]; then
    echo "4. Test with Gmail API (sends real email using OAuth2):"
    echo "   curl \"$URL?sendEmail=true&emailMethod=api&to=andrabohm@gmail.com,Teri.birch@gmail.com\""
fi
echo "==============================================================="

# Final status report
echo ""
echo "EMAIL CONFIGURATION STATUS:"
if [ "$smtp_configured" = true ]; then
    echo "✓ Gmail SMTP is configured with user: $GMAIL_USER"
else
    echo "⚠️ Gmail SMTP is NOT configured. To enable it:"
    echo "1. Edit email-config.sh and set your Gmail address and App Password"
    echo "2. Create an App Password in your Google Account security settings"
fi

if [ "$api_configured" = true ]; then
    echo "✓ Gmail API is configured with client ID: $GMAIL_CLIENT_ID"
else
    echo "⚠️ Gmail API is NOT configured. To enable it:"
    echo "1. Create a project in Google Cloud Console"
    echo "2. Enable the Gmail API and create OAuth credentials" 
    echo "3. Generate a refresh token using OAuth Playground"
    echo "4. Update email-config.sh with your credentials and redeploy"
fi

echo ""
echo "NOTE: You can always use the Test Email option which works without any configuration."