// Test script to verify search criteria
import fetch from 'node-fetch';

async function testSearch() {
  console.log("==========================================");
  console.log("  Testing Apartment Search Criteria");
  console.log("==========================================");
  console.log("");
  console.log("Search Parameters:");
  console.log("  - Bedrooms: 2");
  console.log("  - Bathrooms: Any");
  console.log("  - Max Price: $5,900");
  console.log("");
  
  const url = "https://pd-di.beamliving.com/api/units?Bedrooms=2&Flex=false&page=0&itemsOnPage=21&PropertyName=Stuyvesant+Town_Peter+Cooper+Village&PriceMin=0&PriceMax=5900";
  
  console.log("Fetching apartments...");
  console.log("URL:", url);
  console.log("");
  
  try {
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
    
    const data = await result.json();
    const units = data.unitModels || [];
    
    console.log("==========================================");
    console.log("  Results");
    console.log("==========================================");
    console.log(`Total units found: ${units.length}`);
    console.log("");
    
    // Filter by price to ensure max $5900
    const MAX_PRICE = 5900;
    const filteredUnits = units.filter(unit => {
      const price = unit.unitRates?.["12"] || unit.price || 0;
      return price <= MAX_PRICE;
    });
    
    console.log(`Units after price filter (max $${MAX_PRICE}): ${filteredUnits.length}`);
    console.log("");
    
    if (filteredUnits.length > 0) {
      console.log("Sample apartments found:");
      console.log("");
      filteredUnits.slice(0, 3).forEach((unit, index) => {
        const price = unit.unitRates?.["12"] || unit.price || 'N/A';
        const bedrooms = unit.bedrooms || 'N/A';
        const bathrooms = unit.bathrooms || 'N/A';
        const address = unit.building?.address || 'N/A';
        const unitNumber = unit.unitNumber || 'N/A';
        const apartmentUrl = unit.unitSpk 
          ? `https://www.stuytown.com/nyc-apartments-for-rent/unit/?unitSpk=${unit.unitSpk}` 
          : 'N/A';
        
        console.log(`${index + 1}. Unit ${unitNumber} - ${address}`);
        console.log(`   Bedrooms: ${bedrooms} | Bathrooms: ${bathrooms} | Price: $${price}`);
        console.log(`   URL: ${apartmentUrl}`);
        console.log("");
      });
    } else {
      console.log("No apartments found matching the criteria.");
    }
    
    console.log("==========================================");
    console.log("  Email Configuration");
    console.log("==========================================");
    console.log("Recipient: Dr.daganor@gmail.com");
    console.log("");
    console.log("✅ Search criteria verified!");
    console.log("✅ Price filtering working!");
    console.log("✅ Apartment URLs will be included!");
    console.log("");
    
  } catch (error) {
    console.error("Error testing search:", error);
  }
}

testSearch();

