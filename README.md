# Delhivery Shipment-Tracking API Investigation

A hands-on investigation of the customer-facing Delhivery tracking workflow. I used Chrome DevTools to inspect the request, traced the frontend helper, reproduced an invalid-identifier lookup in Postman, and built a small Node.js client.

> **Scope:** I tested only synthetic identifiers. The API returned no shipment data, so successful tracking of a real shipment was not verified. The endpoint below was observed from the website; this project does not establish it as a supported public API for third-party use.

## What I investigated

- Inspected the tracking page with Chrome DevTools Network.
- Identified a `GET` request and its query parameter.
- Traced the frontend helper that constructs the request.
- Compared browser and Postman responses, including the `Origin` header behaviour.
- Implemented a Node.js client with input validation, timeout handling, response normalization, and bounded retries.
- Tested retry behaviour with a simulated API rather than generating repeated failures against Delhivery.

## Request observed

```http
GET https://dlv-api.delhivery.com/v3/unified-tracking-new?wbn=<waybill-number>
```

The frontend bundle contained a helper named `getUnifiedTrackingForWbn`. It also contained an order-ID lookup helper that used the `ref_id` query parameter.

## Response observed

For the synthetic invalid identifier, the API returned HTTP `200` with an empty `data` array:

```json
{
  "statusCode": 200,
  "request_id": "<request-id>",
  "message": "invalid AWB or very old package",
  "data": []
}
```

This showed that an HTTP-successful request can still produce a business-level "not found" result.

## Origin experiment

- Without an `Origin` header, Postman received `401` with `ERROR: Invalid Origin`.
- Adding `Origin: https://www.delhivery.com` returned the same HTTP `200` invalid-identifier response.
- The browser response included `Access-Control-Allow-Origin: https://www.delhivery.com`.

This was a limited observation, not a complete analysis of Delhivery's security controls. Origin validation and browser CORS are different mechanisms. No cookies, session tokens, or authorization credentials were copied into the client.

## Node.js implementation

The project contains:

- `track.js` — sends the tracking request and normalizes the response.
- `retry.js` — bounded retries for selected transient failures, using exponential backoff and `Retry-After` when available.
- `retry-demo.js` — tests retry behaviour with a simulated API that returns two `503` responses followed by `200`.

The normalized response uses a project-defined shape with `httpStatus`, `apiStatusCode`, `requestId`, `message`, `found`, and `shipments`.

## Run locally

Requirements: Node.js 18 or later.

```bash
# Run the retry simulation
node retry-demo.js

# Run the tracking client with a synthetic test value
node track.js 9876543210987

# Check local input validation
node track.js INVALID123
node track.js
```

The synthetic numeric value is not a real shipment identifier. The expected lookup result is an empty array.

## Limitations

- No valid AWB or Order ID was available; successful tracking and shipment-history parsing were not tested.
- The observed endpoint may be undocumented, private, or subject to change; do not assume it is a supported integration API.
- Rate limits, pagination, webhooks, and successful shipment-event normalization were not tested.
- Use only identifiers you are authorized to access. Do not publish real tracking details, cookies, or authorization headers.
