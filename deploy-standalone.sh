#!/bin/bash

# Set parameters
PROJECT_ID="apartments-454516"
REGION="us-central1"
FUNCTION_NAME="stuy-apartments-standalone"

# Enable more verbose output
set -x

# Configure gcloud for the project
gcloud config set project $PROJECT_ID

# Create temporary directory for deployment
mkdir -p temp-deploy

# Print current directory and files to debug
echo "Current directory: $(pwd)"
echo "Listing packages/functions directory:"
ls -la packages/functions/

# Verify if files exist before copying
if [ ! -f "packages/functions/standalone.js" ]; then
  echo "Error: standalone.js not found in packages/functions directory"
  exit 1
fi

if [ ! -f "packages/functions/standalone-package.json" ]; then
  echo "Error: standalone-package.json not found in packages/functions directory"
  exit 1
fi

# Copy files to the temporary directory
echo "Copying files to temp-deploy directory..."
cp -v packages/functions/standalone.js temp-deploy/index.js
cp -v packages/functions/standalone-package.json temp-deploy/package.json

# Verify files were copied successfully
echo "Listing temp-deploy directory:"
ls -la temp-deploy/

# Change to temporary directory
cd temp-deploy || { echo "Failed to change to temp-deploy directory"; exit 1; }
echo "Now in directory: $(pwd)"

# Install dependencies
echo "Installing dependencies..."
npm install --production

# Deploy the function
echo "Deploying function..."
gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=apartmentTestHandler \
  --source=. \
  --allow-unauthenticated \
  --timeout=60s

# Get the deployed function URL
URL=$(gcloud functions describe $FUNCTION_NAME --region=$REGION --format="value(serviceConfig.uri)")

# Return to original directory
cd ..
echo "Back to directory: $(pwd)"

# Clean up
echo "Cleaning up temporary directory..."
rm -rf temp-deploy

echo "Function deployed successfully!"
echo "Function URL: $URL"
echo ""
echo "To test the function, run:"
echo "curl $URL"

# Disable verbose output
set +x 