import { gcpHandler } from './cron';
import { gcpApiHandler } from './lambda';
import { testHandler } from './test';
import { testEmailHandler } from './test-email';
import { testNodemailerHandler } from './test-nodemailer';
import { directTestHandler } from './direct-test';
import * as functions from '@google-cloud/functions-framework';
// Register the Cloud Function handlers
functions.http('cronHandler', gcpHandler);
functions.http('apiHandler', gcpApiHandler);
functions.http('testHandler', testHandler);
functions.http('testEmailHandler', testEmailHandler);
functions.http('testNodemailerHandler', testNodemailerHandler);
functions.http('directTestHandler', directTestHandler);
// Export the handlers for direct imports
export { gcpHandler, gcpApiHandler, testHandler, testEmailHandler, testNodemailerHandler, directTestHandler };
//# sourceMappingURL=index.js.map