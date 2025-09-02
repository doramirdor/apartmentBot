#!/bin/bash
set -e

# Variables
PROJECT_ID="apartments-454516"
REGION="us-central1"
FUNCTION_NAME="stuy-apartments-direct-test"

# Make sure gcloud is configured for the right project
echo "Configuring gcloud for project $PROJECT_ID..."
gcloud config set project $PROJECT_ID

# Navigate to the functions directory
cd packages/functions

# Install dependencies
npm install
npm install node-fetch@2.6.9 --save

# Deploy the function
echo "Deploying function $FUNCTION_NAME..."
gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=directTestHandler \
  --source=. \
  --allow-unauthenticated \
  --set-env-vars=IS_LOCAL=false \
  --timeout=540s

# Get the deployed URL
URL=$(gcloud functions describe $FUNCTION_NAME --region=$REGION --format="value(serviceConfig.uri)")

echo "Function deployed successfully!"
echo "Function URL: $URL"
echo ""
echo "To test the function, run:"
echo "curl $URL" 