#!/bin/bash
# Script to test email system by sending all apartments to Or's email

set -e

PROJECT_ID="apartments-454516"
REGION="us-central1"
FUNCTION_NAME="stuy-apartments-cron"

# Get Or's email from command line or use default
OR_EMAIL="${1:-or@example.com}"

if [ "$OR_EMAIL" == "or@example.com" ]; then
  echo "⚠️  Please provide Or's email address as the first argument"
  echo "Usage: ./test-send-all-apartments.sh or@email.com"
  echo ""
  read -p "Enter Or's email address: " OR_EMAIL
  if [ -z "$OR_EMAIL" ]; then
    echo "Error: Email address is required"
    exit 1
  fi
fi

echo "=========================================="
echo "  Testing Email System"
echo "=========================================="
echo "Recipient: $OR_EMAIL"
echo "Mode: Send ALL apartments (test mode)"
echo ""

source /opt/homebrew/share/google-cloud-sdk/path.zsh.inc 2>/dev/null || true

# Load Gmail API credentials
if [ -f "email-config.sh" ]; then
  source email-config.sh
  echo "✓ Gmail API credentials loaded"
else
  echo "⚠️  Warning: email-config.sh not found. Gmail credentials may not be set."
fi

# Update function with test environment variables
echo "Updating function with test environment variables..."
ENV_VARS="SEND_ALL_FOR_TEST=true,TEST_EMAIL=$OR_EMAIL,GCP_PROJECT_ID=$PROJECT_ID,IS_LOCAL=false"

# Add Gmail credentials if available
if [ -n "$GMAIL_CLIENT_ID" ] && [ -n "$GMAIL_CLIENT_SECRET" ] && [ -n "$GMAIL_REFRESH_TOKEN" ]; then
  ENV_VARS="$ENV_VARS,GMAIL_CLIENT_ID=$GMAIL_CLIENT_ID,GMAIL_CLIENT_SECRET=$GMAIL_CLIENT_SECRET,GMAIL_REFRESH_TOKEN=$GMAIL_REFRESH_TOKEN,GMAIL_USER=$GMAIL_USER"
  echo "✓ Including Gmail API credentials"
fi

gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=cronHandler \
  --source=packages/functions \
  --allow-unauthenticated \
  --update-env-vars="$ENV_VARS" \
  --service-account=$PROJECT_ID@appspot.gserviceaccount.com \
  --project=$PROJECT_ID \
  --timeout=540s

# Get the function URL
FUNCTION_URL=$(gcloud functions describe $FUNCTION_NAME --gen2 --region=$REGION --format="value(serviceConfig.uri)" --project=$PROJECT_ID 2>/dev/null)

echo ""
echo "=========================================="
echo "  Triggering Test Email"
echo "=========================================="
echo "Calling function to send test email..."
echo ""

# Trigger the function
RESPONSE=$(curl -s "$FUNCTION_URL")
echo "Response:"
echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"

echo ""
echo "=========================================="
echo "  Test Complete"
echo "=========================================="
echo ""
echo "Check $OR_EMAIL inbox for the test email!"
echo ""
echo "To disable test mode and return to normal operation, run:"
echo "  gcloud functions deploy $FUNCTION_NAME --gen2 --region=$REGION --update-env-vars=SEND_ALL_FOR_TEST=false --source=packages/functions --project=$PROJECT_ID"


