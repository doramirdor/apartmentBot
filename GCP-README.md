# Stuy Apartments Tracker - GCP Deployment

This document provides instructions for deploying the Stuy Apartments tracker to Google Cloud Platform (GCP) in the `apartments-454516` project.

## Prerequisites

1. **Google Cloud SDK**: Make sure you have the [gcloud CLI](https://cloud.google.com/sdk/docs/install) installed.
2. **Node.js and npm**: You need Node.js version 16 or higher.
3. **GCP Project Access**: You need access to the `apartments-454516` project with permissions to:
   - Create/deploy Cloud Functions
   - Create/access Cloud Storage buckets
   - Access Secret Manager
   - Create Cloud Scheduler jobs

## Setup Email Authentication

This application uses Gmail API to send emails. You need to:

1. Enable Gmail API in your GCP project:
   ```bash
   gcloud services enable gmail.googleapis.com --project=apartments-454516
   ```

2. Create OAuth 2.0 credentials:
   - Go to [API Credentials](https://console.cloud.google.com/apis/credentials) in the GCP Console
   - Create an OAuth client ID (Web application type)
   - Add `https://developers.google.com/oauthplayground` to the authorized redirect URIs

3. Get an access token:
   - Go to [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
   - Configure OAuth 2.0 to use your credentials (click the gear icon)
   - Select Gmail API v1 → `https://www.googleapis.com/auth/gmail.send`
   - Click "Authorize APIs" and complete the authorization flow
   - Exchange the authorization code for an access token
   - Copy the access token

4. Store the access token in Secret Manager:
   ```bash
   echo "YOUR_ACCESS_TOKEN" | gcloud secrets create gmail-access-token --data-file=- --project=apartments-454516
   ```

## Deployment

### Option 1: Automated Deployment

Use the provided deployment script:

1. Make the script executable:
   ```bash
   chmod +x deploy-gcp.sh
   ```

2. Run the script:
   ```bash
   ./deploy-gcp.sh
   ```

The script will:
- Verify and create necessary resources (Storage bucket, Secret Manager secret)
- Deploy the Cloud Function
- Set up the Cloud Scheduler job to run the function every 15 minutes

### Option 2: Manual Deployment

If you prefer to deploy manually:

1. Create a GCS bucket if it doesn't exist:
   ```bash
   gsutil mb -l us-central1 gs://stuy-data-prod
   ```

2. Install dependencies:
   ```bash
   cd packages/functions
   npm install
   ```

3. Deploy the Cloud Function:
   ```bash
   gcloud functions deploy stuy-apartments-cron \
     --gen2 \
     --runtime=nodejs20 \
     --region=us-central1 \
     --trigger-http \
     --entry-point=gcpHandler \
     --source=. \
     --allow-unauthenticated \
     --set-env-vars=GCP_PROJECT_ID=apartments-454516,IS_LOCAL=false \
     --service-account=apartments-454516@appspot.gserviceaccount.com \
     --project=apartments-454516
   ```

4. Create a Cloud Scheduler job to trigger the function:
   ```bash
   FUNCTION_URL=$(gcloud functions describe stuy-apartments-cron --gen2 --region=us-central1 --format="value(serviceConfig.uri)" --project=apartments-454516)
   
   gcloud scheduler jobs create http stuy-apartments-cron-job \
     --location=us-central1 \
     --schedule="*/15 * * * *" \
     --uri="$FUNCTION_URL" \
     --http-method=GET \
     --attempt-deadline=540s \
     --time-zone=America/New_York \
     --project=apartments-454516
   ```

## Testing

You can test the deployed function by:

1. Testing the HTTP trigger directly:
   ```bash
   FUNCTION_URL=$(gcloud functions describe stuy-apartments-cron --gen2 --region=us-central1 --format="value(serviceConfig.uri)" --project=apartments-454516)
   curl "$FUNCTION_URL"
   ```

2. Testing the scheduled job:
   ```bash
   gcloud scheduler jobs run stuy-apartments-cron-job --location=us-central1 --project=apartments-454516
   ```

## Monitoring

- View Cloud Function logs:
  ```bash
  gcloud functions logs read stuy-apartments-cron --gen2 --region=us-central1 --project=apartments-454516
  ```

- Check Cloud Scheduler job execution:
  ```bash
  gcloud scheduler jobs list --location=us-central1 --project=apartments-454516
  ```

## Troubleshooting

If you encounter issues:

1. **Email sending failures**: Check that the Gmail API is enabled and your access token is valid. Access tokens typically expire after some time - you may need to refresh it and update the secret.

2. **Storage issues**: Verify the service account has proper permissions on the GCS bucket:
   ```bash
   gsutil iam ch serviceAccount:apartments-454516@appspot.gserviceaccount.com:objectAdmin gs://stuy-data-prod
   ```

3. **Function timeouts**: If the function is timing out, you can increase the timeout duration in the deployment command.

4. **Missing secrets**: Ensure the Secret Manager secret exists and is accessible to the function's service account.

## Maintenance

- **Access Token Renewal**: Gmail OAuth access tokens typically expire. Schedule regular updates to the token by repeating the OAuth 2.0 authorization process and updating the Secret Manager.

- **Function Updates**: To update the function code, simply redeploy using the deployment steps above.

- **Monitoring**: Set up Cloud Monitoring alerts for any function failures to be notified if issues occur. 