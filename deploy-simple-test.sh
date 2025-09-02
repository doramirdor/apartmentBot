#!/bin/bash

# Set parameters
PROJECT_ID="apartments-454516"
REGION="us-central1"
FUNCTION_NAME="stuy-apartments-simple-test"

# Configure gcloud
echo "Configuring gcloud for project $PROJECT_ID..."
gcloud config set project $PROJECT_ID

# Navigate to the functions directory
cd packages/functions

# Install dependencies
npm install

# Deploy the function
echo "Deploying function $FUNCTION_NAME..."
gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=simpleTestHandler \
  --source=. \
  --allow-unauthenticated \
  --set-env-vars=IS_LOCAL=false \
  --timeout=60s

# Get the deployed URL
URL=$(gcloud functions describe $FUNCTION_NAME --region=$REGION --format="value(serviceConfig.uri)")

echo "Function deployed successfully!"
echo "Function URL: $URL"
echo ""
echo "To test the function, run:"
echo "curl $URL" 