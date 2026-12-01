
const { fetchWithRetry } = require("./retry");

let requestCount = 0;

// Simulates an external API.
async function fakeFetch() {
  requestCount++;

  console.log(`Simulated request: ${requestCount}`);

  if (requestCount <= 2) {
    return new Response(
      JSON.stringify({ message: "Temporary server failure" }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  return new Response(
    JSON.stringify({ message: "Success" }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }
  );
}

async function main() {
  const response = await fetchWithRetry(
    "https://example.test/api",
    {},
    { maxRetries: 2, fetchImpl: fakeFetch }
  );

  console.log("Final HTTP status:", response.status);
  console.log("Total requests:", requestCount);
  console.log("Response:", await response.json());
}

main().catch(console.error);
