"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.directTestHandler = exports.testNodemailerHandler = exports.testEmailHandler = exports.testHandler = exports.gcpApiHandler = exports.gcpHandler = void 0;
const cron_1 = require("./cron");
Object.defineProperty(exports, "gcpHandler", { enumerable: true, get: function () { return cron_1.gcpHandler; } });
const lambda_1 = require("./lambda");
Object.defineProperty(exports, "gcpApiHandler", { enumerable: true, get: function () { return lambda_1.gcpApiHandler; } });
const test_1 = require("./test");
Object.defineProperty(exports, "testHandler", { enumerable: true, get: function () { return test_1.testHandler; } });
const test_email_1 = require("./test-email");
Object.defineProperty(exports, "testEmailHandler", { enumerable: true, get: function () { return test_email_1.testEmailHandler; } });
const test_nodemailer_1 = require("./test-nodemailer");
Object.defineProperty(exports, "testNodemailerHandler", { enumerable: true, get: function () { return test_nodemailer_1.testNodemailerHandler; } });
const direct_test_1 = require("./direct-test");
Object.defineProperty(exports, "directTestHandler", { enumerable: true, get: function () { return direct_test_1.directTestHandler; } });
const functions = require("@google-cloud/functions-framework");
// Register the Cloud Function handlers
functions.http('cronHandler', cron_1.gcpHandler);
functions.http('apiHandler', lambda_1.gcpApiHandler);
functions.http('testHandler', test_1.testHandler);
functions.http('testEmailHandler', test_email_1.testEmailHandler);
functions.http('testNodemailerHandler', test_nodemailer_1.testNodemailerHandler);
functions.http('directTestHandler', direct_test_1.directTestHandler);
//# sourceMappingURL=index.js.map