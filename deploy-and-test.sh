#!/bin/bash
set -e

# Variables
PROJECT_ID="apartments-454516"
REGION="us-central1"
FUNCTION_NAME="stuy-apartments-cron"

echo "=========================================="
echo "  Deploying Apartment Finder Function"
echo "=========================================="
echo ""
echo "Search Criteria:"
echo "  - 2 Bedrooms"
echo "  - Any Bathrooms"
echo "  - Max Price: \$5,900"
echo "  - Email: Dr.daganor@gmail.com"
echo ""

# Make sure gcloud is configured
echo "Configuring gcloud for project $PROJECT_ID..."
gcloud config set project $PROJECT_ID

# Navigate to functions directory
cd packages/functions

# Build TypeScript first
echo ""
echo "Building TypeScript..."
npm run build || {
  echo "Build failed, but continuing with deployment (Cloud Build will compile)..."
}

# Deploy the function
echo ""
echo "Deploying function $FUNCTION_NAME..."
gcloud functions deploy $FUNCTION_NAME \
  --gen2 \
  --runtime=nodejs20 \
  --region=$REGION \
  --trigger-http \
  --entry-point=cronHandler \
  --source=. \
  --allow-unauthenticated \
  --set-env-vars=GCP_PROJECT_ID=$PROJECT_ID,IS_LOCAL=false \
  --service-account=$PROJECT_ID@appspot.gserviceaccount.com \
  --project=$PROJECT_ID \
  --timeout=540s

# Get the deployed URL
FUNCTION_URL=$(gcloud functions describe $FUNCTION_NAME --gen2 --region=$REGION --format="value(serviceConfig.uri)")

echo ""
echo "=========================================="
echo "  Deployment Successful!"
echo "=========================================="
echo "Function URL: $FUNCTION_URL"
echo ""

# Test the function
echo "=========================================="
echo "  Testing Function"
echo "=========================================="
echo "Calling function to test..."
echo ""

RESPONSE=$(curl -s "$FUNCTION_URL")
echo "Response:"
echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"

echo ""
echo "=========================================="
echo "  Test Complete"
echo "=========================================="
echo ""
echo "To check function logs:"
echo "  gcloud functions logs read $FUNCTION_NAME --gen2 --region=$REGION --limit=10"
echo ""
echo "To manually trigger the function:"
echo "  curl '$FUNCTION_URL'"
echo ""

