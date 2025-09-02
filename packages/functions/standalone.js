// Standalone function for GCP Functions
// No dependencies on the rest of the project

const fetch = require('node-fetch');

// Direct test handler
exports.directTestHandler = async (req, res) => {
  try {
    console.log("Starting direct test function...");
    
    // Common headers for both requests
    const headers = {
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
    };
    
    // First call: 2-3 bedrooms, 2 bathrooms
    const url1 =
      "https://pd-di.beamliving.com/api/units?Bedrooms=2-3&bathrooms=2&Flex=false&page=0&itemsOnPage=21&PropertyName=Stuyvesant+Town_Peter+Cooper+Village";
    
    console.log("Fetching data from URL 1 (2-3BR, 2BA):", url1);
    
    const result1 = await fetch(url1, {
      headers,
      method: "GET",
    });
    
    // Second call: 3 bedrooms, 1 bathroom
    const url2 =
      "https://pd-di.beamliving.com/api/units?Bedrooms=3&bathrooms=1&Flex=false&page=0&itemsOnPage=21&PropertyName=Stuyvesant+Town_Peter+Cooper+Village";
    
    console.log("Fetching data from URL 2 (3BR, 1BA):", url2);
    
    const result2 = await fetch(url2, {
      headers,
      method: "GET",
    });
    
    // Parse both responses
    const data1 = await result1.json();
    const data2 = await result2.json();
    
    console.log(`Found ${data1.unitModels?.length || 0} units (2-3BR, 2BA)`);
    console.log(`Found ${data2.unitModels?.length || 0} units (3BR, 1BA)`);
    
    // Process sample apartments from both results
    let sampleApartment1 = null;
    let formattedApartment1 = null;
    let sampleApartment2 = null;
    let formattedApartment2 = null;
    
    if (data1.unitModels && data1.unitModels.length > 0) {
      sampleApartment1 = data1.unitModels[0];
      formattedApartment1 = formatApartmentData(sampleApartment1);
    }
    
    if (data2.unitModels && data2.unitModels.length > 0) {
      sampleApartment2 = data2.unitModels[0];
      formattedApartment2 = formatApartmentData(sampleApartment2);
    }
    
    // Return the combined results
    res.status(200).send({
      message: 'Direct apartment API test successful',
      call1: {
        criteria: '2-3 bedrooms, 2 bathrooms',
        totalUnits: data1.unitModels?.length || 0,
        sampleUnit: sampleApartment1,
        formattedUnit: formattedApartment1
      },
      call2: {
        criteria: '3 bedrooms, 1 bathroom',
        totalUnits: data2.unitModels?.length || 0,
        sampleUnit: sampleApartment2,
        formattedUnit: formattedApartment2
      },
      totalUnitsAcrossBothCalls: (data1.unitModels?.length || 0) + (data2.unitModels?.length || 0),
      time: new Date().toISOString()
    });
  } catch (error) {
    console.error('Direct test failed:', error);
    res.status(500).send({
      error: 'Direct test function failed',
      details: error.message || String(error)
    });
  }
};

function formatApartmentData(unit) {
  if (!unit) return null;
  
  const price = unit.unitRates?.["12"] || unit.price || 'N/A';
  const size = unit.sqft || 'N/A';
  const address = unit.building?.address || 'N/A';
  const bedrooms = unit.bedrooms || 'N/A';
  const bathrooms = unit.bathrooms || 'N/A';
  const neighborhood = unit.property?.name || 'N/A';
  const finish = unit.finish?.name || 'N/A';
  const details = unit.amenities?.map(amenity => amenity.friendlyDescription).join(", ") || 'N/A';
  const availableDate = unit.availableDate ? new Date(unit.availableDate).toISOString().slice(0, 10) : 'N/A';
  const unitNumber = unit.unitNumber || 'N/A';
  const virtualTourUrl = unit.virtualTourUrl || 'N/A';
  const incentives = unit.incentives?.join(", ") || 'None';
  
  // Generate apartment URL for StuyTown website
  const apartmentUrl = unit.unitSpk 
    ? `https://www.stuytown.com/nyc-apartments-for-rent/unit/?unitSpk=${unit.unitSpk}` 
    : 'https://www.stuytown.com/apartments';
  
  return `
  ${neighborhood} - ${address}, Unit ${unitNumber}
  Bedrooms: ${bedrooms}
  Bathrooms: ${bathrooms}
  Price: $${price}
  Finish: ${finish}
  Size: ${size} sqft
  Available Date: ${availableDate}
  Apartment URL: ${apartmentUrl}
  Virtual Tour: ${virtualTourUrl}
  Incentives: ${incentives}
  Features: ${details}
  `;
}

function formatApartmentHtml(unit) {
  if (!unit) return '';
  
  const price = unit.unitRates?.["12"] || unit.price || 'N/A';
  const size = unit.sqft || 'N/A';
  const address = unit.building?.address || 'N/A';
  const bedrooms = unit.bedrooms || 'N/A';
  const bathrooms = unit.bathrooms || 'N/A';
  const neighborhood = unit.property?.name || 'N/A';
  const finish = unit.finish?.name || 'N/A';
  const details = unit.amenities?.map(amenity => amenity.friendlyDescription).join(", ") || 'N/A';
  const availableDate = unit.availableDate ? new Date(unit.availableDate).toISOString().slice(0, 10) : 'N/A';
  const unitNumber = unit.unitNumber || 'N/A';
  const virtualTourUrl = unit.virtualTourUrl || 'None';
  const incentives = unit.incentives?.join(", ") || 'None';
  
  // Generate apartment URL for StuyTown website
  const apartmentUrl = unit.unitSpk 
    ? `https://www.stuytown.com/nyc-apartments-for-rent/unit/?unitSpk=${unit.unitSpk}` 
    : 'https://www.stuytown.com/apartments';
  
  return `
  <div style="font-family: Arial, sans-serif; margin-bottom: 20px; border: 1px solid #ddd; padding: 15px; border-radius: 5px;">
    <h2 style="color: #2c5aa0;">${neighborhood} - ${address}, Unit ${unitNumber}</h2>
    <p><strong>Price:</strong> $${price}</p>
    <p><strong>Size:</strong> ${size} sqft</p>
    <p><strong>Bedrooms:</strong> ${bedrooms} | <strong>Bathrooms:</strong> ${bathrooms}</p>
    <p><strong>Finish:</strong> ${finish}</p>
    <p><strong>Available Date:</strong> ${availableDate}</p>
    <p><strong>Incentives:</strong> ${incentives}</p>
    <p><strong>Features:</strong> ${details}</p>
    <p><strong>🏠 <a href="${apartmentUrl}" target="_blank" style="color: #2c5aa0; text-decoration: none;">View Apartment Details</a></strong></p>
    ${virtualTourUrl !== 'None' ? `<p><strong>🎥 <a href="${virtualTourUrl}" target="_blank" style="color: #e74c3c; text-decoration: none;">View Virtual Tour</a></strong></p>` : ''}
  </div>
  `;
} 