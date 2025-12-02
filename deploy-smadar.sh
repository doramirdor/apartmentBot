#!/bin/bash
set -e

# Variables for Smadar's instance
PROJECT_ID="apartments-454516"
REGION="us-central1"
BUCKET_NAME="stuy-data-smadar"
FUNCTION_NAME="stuy-apartments-smadar"
SCHEDULER_JOB_NAME="stuy-apartments-smadar-job"

# Make sure gcloud is configured for the right project
echo "Configuring gcloud for project $PROJECT_ID..."
gcloud config set project $PROJECT_ID

# Load Gmail API configuration if available
EMAIL_CONFIG_FILE="email-config.sh"
if [ -f "$EMAIL_CONFIG_FILE" ]; then
  echo "Loading email configuration from $EMAIL_CONFIG_FILE..."
  source "$EMAIL_CONFIG_FILE"
else
  echo "Email configuration file not found. Creating template..."
  cat > "$EMAIL_CONFIG_FILE" << EOL
#!/bin/bash
# Email configuration for the apartment finder
# This file should not be committed to the repository

# Email settings for Gmail
export GMAIL_USER="dor@get-zenith.com"

# Gmail API method (OAuth2)
# To set up Gmail API:
# 1. Go to https://console.cloud.google.com/
# 2. Create a new project or use existing project
# 3. Enable the Gmail API
# 4. Create OAuth credentials (Desktop app)
# 5. Go to https://developers.google.com/oauthplayground/
# 6. Set up and authorize using your client ID and secret
# 7. Generate refresh token
export GMAIL_CLIENT_ID=""  # Add your client ID here
export GMAIL_CLIENT_SECRET=""  # Add your client secret here
export GMAIL_REFRESH_TOKEN=""  # Add your refresh token here
EOL
  chmod +x "$EMAIL_CONFIG_FILE"
  echo "Please edit $EMAIL_CONFIG_FILE with your Gmail API credentials and then re-run this script."
  exit 1
fi

# Check if Gmail API credentials are configured
if [ -z "$GMAIL_CLIENT_ID" ] || [ -z "$GMAIL_CLIENT_SECRET" ] || [ -z "$GMAIL_REFRESH_TOKEN" ]; then
  echo "Gmail API credentials are not properly configured in $EMAIL_CONFIG_FILE."
  echo "Please update the file with your credentials and re-run this script."
  exit 1
fi

# Create storage bucket if it doesn't exist
echo "Checking if bucket $BUCKET_NAME exists..."
if ! gcloud storage buckets describe gs://$BUCKET_NAME > /dev/null 2>&1; then
  echo "Creating bucket $BUCKET_NAME..."
  gcloud storage buckets create gs://$BUCKET_NAME --location=$REGION
else
  echo "Bucket $BUCKET_NAME already exists."
fi

# Enable required APIs
echo "Enabling required APIs..."
gcloud services enable \
  cloudfunctions.googleapis.com \
  storage.googleapis.com \
  cloudscheduler.googleapis.com \
  secretmanager.googleapis.com \
  gmail.googleapis.com

# Create temporary directory for deployment
echo "Creating temporary directory for deployment..."
mkdir -p temp-deploy-smadar

# Copy the standalone function to the temp directory
echo "Copying standalone function to temp directory..."
cp -v standalone-function/index.js temp-deploy-smadar/index.js
cp -v standalone-function/package.json temp-deploy-smadar/package.json

# Change directory to the temp directory
cd temp-deploy-smadar

# Install dependencies
echo "Installing dependencies..."
npm install --production

# Deploy the function
echo "Deploying Cloud Function $FUNCTION_NAME..."
gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=apartmentTestHandler \
  --source=. \
  --allow-unauthenticated \
  --set-env-vars=GMAIL_USER=$GMAIL_USER,GMAIL_CLIENT_ID=$GMAIL_CLIENT_ID,GMAIL_CLIENT_SECRET=$GMAIL_CLIENT_SECRET,GMAIL_REFRESH_TOKEN=$GMAIL_REFRESH_TOKEN,BUCKET_NAME=$BUCKET_NAME \
  --service-account=$PROJECT_ID@appspot.gserviceaccount.com \
  --timeout=540s

# Get the deployed URL
FUNCTION_URL=$(gcloud functions describe $FUNCTION_NAME --gen2 --region=$REGION --format="value(serviceConfig.uri)")

# Create or update the Cloud Scheduler job
echo "Setting up Cloud Scheduler job $SCHEDULER_JOB_NAME..."
if gcloud scheduler jobs describe $SCHEDULER_JOB_NAME --location=$REGION > /dev/null 2>&1; then
  # Update existing job with sendEmail=true parameter
  gcloud scheduler jobs update http $SCHEDULER_JOB_NAME \
    --location=$REGION \
    --schedule="*/15 * * * *" \
    --uri="$FUNCTION_URL?sendEmail=true&emailMethod=api&to=smadarda@gmail.com" \
    --http-method=GET \
    --attempt-deadline=540s \
    --time-zone=America/New_York
else
  # Create new job with sendEmail=true parameter
  gcloud scheduler jobs create http $SCHEDULER_JOB_NAME \
    --location=$REGION \
    --schedule="*/15 * * * *" \
    --uri="$FUNCTION_URL?sendEmail=true&emailMethod=api&to=smadarda@gmail.com" \
    --http-method=GET \
    --attempt-deadline=540s \
    --time-zone=America/New_York
fi

# Return to original directory and clean up
cd ..
rm -rf temp-deploy-smadar

echo "Deployment completed successfully!"
echo "Cloud Function URL: $FUNCTION_URL"
echo "Cloud Scheduler job: $SCHEDULER_JOB_NAME"
echo ""
echo "To test the function manually, run:"
echo "curl '$FUNCTION_URL?sendEmail=true&emailMethod=api&to=smadarda@gmail.com'"