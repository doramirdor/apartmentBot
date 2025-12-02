"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gcpApiHandler = exports.handler = void 0;
const api_1 = require("sst/node/api");
const utils_1 = require("./utils");
// AWS Lambda handler for backward compatibility
exports.handler = (0, api_1.ApiHandler)(async (_evt) => {
    const res = await (0, utils_1.findNewApartments)();
    return {
        statusCode: 200,
        body: JSON.stringify(res),
    };
});
// GCP Cloud Function handler
const gcpApiHandler = async (req, res) => {
    try {
        const result = await (0, utils_1.findNewApartments)();
        res.status(200).send(result);
    }
    catch (error) {
        console.error('Error executing API function:', error);
        res.status(500).send({ error: 'Function execution failed' });
    }
};
exports.gcpApiHandler = gcpApiHandler;
//# sourceMappingURL=lambda.js.map