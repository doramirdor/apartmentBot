#!/bin/bash
set -e

# Variables
PROJECT_ID="apartments-454516"
REGION="us-central1"
FUNCTION_NAME_1="stuy-apartments-test"
FUNCTION_NAME_2="stuy-apartments-email-test"
FUNCTION_NAME_3="stuy-apartments-nodemailer-test"

# Make sure gcloud is configured for the right project
echo "Configuring gcloud for project $PROJECT_ID..."
gcloud config set project $PROJECT_ID

# Install dependencies
cd packages/functions
npm install
cd ../..

# Deploy the first test function
echo "Deploying test Cloud Function $FUNCTION_NAME_1..."
gcloud functions deploy $FUNCTION_NAME_1 \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=testHandler \
  --source=packages/functions \
  --allow-unauthenticated \
  --set-env-vars=GCP_PROJECT_ID=$PROJECT_ID,IS_LOCAL=false \
  --service-account=$PROJECT_ID@appspot.gserviceaccount.com \
  --timeout=540s

# Deploy the email test function
echo "Deploying email test Cloud Function $FUNCTION_NAME_2..."
gcloud functions deploy $FUNCTION_NAME_2 \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=testEmailHandler \
  --source=packages/functions \
  --allow-unauthenticated \
  --set-env-vars=GCP_PROJECT_ID=$PROJECT_ID,IS_LOCAL=false \
  --service-account=$PROJECT_ID@appspot.gserviceaccount.com \
  --timeout=540s

# Deploy the nodemailer test function
echo "Deploying nodemailer test Cloud Function $FUNCTION_NAME_3..."
gcloud functions deploy $FUNCTION_NAME_3 \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=testNodemailerHandler \
  --source=packages/functions \
  --allow-unauthenticated \
  --set-env-vars=GCP_PROJECT_ID=$PROJECT_ID,IS_LOCAL=false \
  --service-account=$PROJECT_ID@appspot.gserviceaccount.com \
  --timeout=540s

# Get the deployed URLs
FUNCTION_URL_1=$(gcloud functions describe $FUNCTION_NAME_1 --gen2 --region=$REGION --format="value(serviceConfig.uri)")
FUNCTION_URL_2=$(gcloud functions describe $FUNCTION_NAME_2 --gen2 --region=$REGION --format="value(serviceConfig.uri)")
FUNCTION_URL_3=$(gcloud functions describe $FUNCTION_NAME_3 --gen2 --region=$REGION --format="value(serviceConfig.uri)")

echo "Test functions deployed successfully!"
echo ""
echo "Function URLs:"
echo "- Basic Test: $FUNCTION_URL_1"
echo "- Gmail API Test: $FUNCTION_URL_2"
echo "- Nodemailer Test: $FUNCTION_URL_3"
echo ""
echo "To test the functions, run:"
echo "curl $FUNCTION_URL_1"
echo "curl $FUNCTION_URL_2"
echo "curl $FUNCTION_URL_3" 