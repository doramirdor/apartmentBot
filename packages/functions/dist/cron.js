"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = exports.gcpHandler = void 0;
const utils_1 = require("./utils");
// GCP Cloud Function handler
const gcpHandler = async (req, res) => {
    try {
        const result = await (0, utils_1.findNewApartments)();
        res.status(200).send(result);
    }
    catch (error) {
        console.error('Error executing function:', error);
        res.status(500).send({ error: 'Function execution failed' });
    }
};
exports.gcpHandler = gcpHandler;
// Keep AWS handler for backwards compatibility
const handler = async () => {
    await (0, utils_1.findNewApartments)();
};
exports.handler = handler;
//# sourceMappingURL=cron.js.map