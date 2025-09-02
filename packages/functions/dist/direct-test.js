// Direct test - no GCP services required
export const directTestHandler = async (req, res) => {
    var _a, _b;
    try {
        console.log("Starting direct test function...");
        // Fetch apartment data directly
        const url = "https://pd-di.beamliving.com/api/units?Bedrooms=2-3&bathrooms=2&Flex=false&page=0&itemsOnPage=21&PropertyName=Stuyvesant+Town_Peter+Cooper+Village";
        console.log("Fetching data from URL:", url);
        const result = await fetch(url, {
            headers: {
                accept: "application/json",
                "accept-language": "en-US,en;q=0.9",
                residentproperty: "ResidentProperty",
                "sec-ch-ua": '"Chromium";v="121", "Not A(Brand";v="99"',
                "sec-ch-ua-mobile": "?0",
                "sec-ch-ua-platform": '"macOS"',
                "sec-fetch-dest": "empty",
                "sec-fetch-mode": "cors",
                "sec-fetch-site": "same-site",
                Referer: "https://www.stuytown.com/",
                "Referrer-Policy": "strict-origin-when-cross-origin",
            },
            method: "GET",
        });
        // Parse the response
        const data = await result.json();
        console.log(`Found ${((_a = data.unitModels) === null || _a === void 0 ? void 0 : _a.length) || 0} apartment units`);
        // Process just one apartment as an example
        let sampleApartment = null;
        let formattedApartment = null;
        if (data.unitModels && data.unitModels.length > 0) {
            sampleApartment = data.unitModels[0];
            formattedApartment = formatApartmentData(sampleApartment);
        }
        // Return the result
        res.status(200).send({
            message: 'Direct apartment API test successful',
            totalUnits: ((_b = data.unitModels) === null || _b === void 0 ? void 0 : _b.length) || 0,
            sampleUnit: sampleApartment,
            formattedUnit: formattedApartment,
            time: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Direct test failed:', error);
        res.status(500).send({
            error: 'Direct test function failed',
            details: error instanceof Error ? error.message : String(error)
        });
    }
};
function formatApartmentData(unit) {
    var _a, _b, _c, _d, _e, _f;
    if (!unit)
        return null;
    const price = ((_a = unit.unitRates) === null || _a === void 0 ? void 0 : _a["12"]) || unit.price || 'N/A';
    const size = unit.sqft || 'N/A';
    const address = ((_b = unit.building) === null || _b === void 0 ? void 0 : _b.address) || 'N/A';
    const bedrooms = unit.bedrooms || 'N/A';
    const bathrooms = unit.bathrooms || 'N/A';
    const neighborhood = ((_c = unit.property) === null || _c === void 0 ? void 0 : _c.name) || 'N/A';
    const finish = ((_d = unit.finish) === null || _d === void 0 ? void 0 : _d.name) || 'N/A';
    const details = ((_e = unit.amenities) === null || _e === void 0 ? void 0 : _e.map((amenity) => amenity.friendlyDescription).join(", ")) || 'N/A';
    const availableDate = unit.availableDate ? new Date(unit.availableDate).toISOString().slice(0, 10) : 'N/A';
    const unitNumber = unit.unitNumber || 'N/A';
    const virtualTourUrl = unit.virtualTourUrl || 'N/A';
    const incentives = ((_f = unit.incentives) === null || _f === void 0 ? void 0 : _f.join(", ")) || 'None';
    return `
  ${neighborhood} - ${address}, Unit ${unitNumber}
  Bedrooms: ${bedrooms}
  Bathrooms: ${bathrooms}
  Price: $${price}
  Finish: ${finish}
  Size: ${size} sqft
  Available Date: ${availableDate}
  Virtual Tour: ${virtualTourUrl}
  Incentives: ${incentives}
  Features: ${details}
  `;
}
//# sourceMappingURL=direct-test.js.map