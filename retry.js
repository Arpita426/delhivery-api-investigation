
const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function getRetryAfter(response) {
  const value = response.headers.get("retry-after");

  if (!value) return null;

  const seconds = Number(value);

  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000);
  }

  const date = Date.parse(value);

  return Number.isNaN(date)
    ? null
    : Math.max(0, date - Date.now());
}

async function fetchWithRetry(
  url,
  options = {},
  { maxRetries = 2, fetchImpl = fetch } = {}
) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let response;

    try {
      response = await fetchImpl(url, {
        ...options,
        signal: AbortSignal.timeout(15000),
      });
    } catch (error) {
      if (attempt === maxRetries || error.name === "AbortError") {
        throw error;
      }

      const delay = 500 * 2 ** attempt;

      console.log(`Network error. Retrying in ${delay} ms...`);
      await sleep(delay);
      continue;
    }

    const retryable =
      response.status === 429 ||
      (response.status >= 500 && response.status <= 599);

    if (!retryable || attempt === maxRetries) {
      return response;
    }

    const delay =
      getRetryAfter(response) ?? 500 * 2 ** attempt;

    console.log(
      `HTTP ${response.status}. Retrying in ${delay} ms...`
    );

    await sleep(delay);
  }

  throw new Error("Request failed after retries.");
}

module.exports = { fetchWithRetry };
