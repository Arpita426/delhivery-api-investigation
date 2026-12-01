const { fetchWithRetry } = require("./retry");

const BASE_URL =
  "https://dlv-api.delhivery.com/v3/unified-tracking-new";

function normalizeTrackingResponse(result, httpStatus) {
  const shipments = Array.isArray(result?.data)
    ? result.data
    : [];

  return {
    httpStatus,
    apiStatusCode: result?.statusCode ?? null,
    requestId: result?.request_id ?? null,
    message: result?.message ?? "No message returned",
    found: shipments.length > 0,
    shipments,
  };
}

async function trackShipment(awb) {
    try{
  // 1. Validate the input
  if (!awb || !/^\d+$/.test(awb)) {
    throw new Error("Please provide a numeric AWB number.");
  }

  // 2. Construct the API URL
  const url = new URL(BASE_URL);
  url.searchParams.set("wbn", awb);

  console.log("Request URL:", url.toString());

//  try {
    // 3. Send the GET request
    // const response = await fetch(url, {
    //   method: "GET",
    //   headers: {
    //     Accept: "application/json",
    //     Origin: "https://www.delhivery.com",
    //   },
    //   signal: AbortSignal.timeout(15000),
    // });
    const response = await fetchWithRetry(
    url,
    {
        method: "GET",
        headers: {
        Accept: "application/json",
        Origin: "https://www.delhivery.com",
        },
    },
    { maxRetries: 2 }
    );

    // 4. Read the response
    const result = await response.json();

    console.log("\nHTTP Status:", response.status);
    console.log("API Message:", result.message);

    // 5. Handle HTTP errors
    if (!response.ok) {
      throw new Error(
        `HTTP Error: ${response.status} ${response.statusText}`
      );
    }

    // 6. Handle application-level results
    // if (Array.isArray(result.data) && result.data.length === 0) {
    //   console.log("No shipment record was returned.");
    //   return;
    // }

    // console.log("Number of records:", result.data?.length ?? 0);
    const normalized = normalizeTrackingResponse(
    result,
    response.status
    );

    console.log(
    "Normalized response:",
    JSON.stringify(normalized, null, 2)
    );

    // Show field names rather than potentially private shipment details.
    if (result.data?.[0]) {
      console.log(
        "Available fields:",
        Object.keys(result.data[0])
      );
    }
  } catch (error) {
    if (error.name === "TimeoutError") {
      console.error("Request timed out.");
    } else {
      console.error("Tracking failed:", error.message);
    }
    process.exitCode = 1;
  }
}

// 7. Get AWB from the command line
const awb = process.argv[2];

trackShipment(awb);
