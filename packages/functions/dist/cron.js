import { findNewApartments } from "./utils";
// GCP Cloud Function handler
export const gcpHandler = async (req, res) => {
    try {
        const result = await findNewApartments();
        res.status(200).send(result);
    }
    catch (error) {
        console.error('Error executing function:', error);
        res.status(500).send({ error: 'Function execution failed' });
    }
};
// Keep AWS handler for backwards compatibility
export const handler = async () => {
    await findNewApartments();
};
//# sourceMappingURL=cron.js.map