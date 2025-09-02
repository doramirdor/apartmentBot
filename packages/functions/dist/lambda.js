import { ApiHandler } from "sst/node/api";
import { findNewApartments } from "./utils";
// AWS Lambda handler for backward compatibility
export const handler = ApiHandler(async (_evt) => {
    const res = await findNewApartments();
    return {
        statusCode: 200,
        body: JSON.stringify(res),
    };
});
// GCP Cloud Function handler
export const gcpApiHandler = async (req, res) => {
    try {
        const result = await findNewApartments();
        res.status(200).send(result);
    }
    catch (error) {
        console.error('Error executing API function:', error);
        res.status(500).send({ error: 'Function execution failed' });
    }
};
//# sourceMappingURL=lambda.js.map