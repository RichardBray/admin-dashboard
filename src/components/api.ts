import * as Sentry from '@sentry/react'

export function captureError(err: unknown) {
  Sentry.captureException(err);
}

export class ApiHttpError extends Error {
  status: number
  endpoint: string
  constructor(status: number, endpoint: string) {
    super(`HTTP ${status}: ${endpoint}`);
    this.name = 'ApiHttpError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

export class AuthenticationError extends Error {
  endpoint: string;
  constructor(endpoint: string) {
    super(`Session expired — re-authentication required (${endpoint})`);
    this.name = 'AuthenticationError';
    this.endpoint = endpoint;
  }
}

export class RateLimitError extends Error {
  retryAfter: number;
  endpoint: string;
  constructor(endpoint: string, retryAfter = 30) {
    super(`429 Too Many Requests: rate limit exceeded (${endpoint})`);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
    this.endpoint = endpoint;
  }
}

export class NetworkError extends Error {
  endpoint: string;
  constructor(endpoint: string) {
    super(`Network error: Failed to fetch (${endpoint})`);
    this.name = 'NetworkError';
    this.endpoint = endpoint;
  }
}

export class TimeoutError extends Error {
  endpoint: string;
  durationMs: number;
  constructor(endpoint: string, durationMs = 30000) {
    super(`Request timeout after ${durationMs}ms (${endpoint})`);
    this.name = 'TimeoutError';
    this.endpoint = endpoint;
    this.durationMs = durationMs;
  }
}

// Shared failures that can fire from any endpoint — these create groupable clusters
function sharedApiFailures(endpoint: string): Array<() => never> {
  return [
    () => { throw new AuthenticationError(endpoint); },
    () => { throw new RateLimitError(endpoint, 30 + Math.floor(Math.random() * 60)); },
    () => { throw new NetworkError(endpoint); },
    () => { throw new TimeoutError(endpoint, 15000 + Math.floor(Math.random() * 30000)); },
    () => { throw new ApiHttpError(401, endpoint); },
    () => { throw new ApiHttpError(403, endpoint); },
    () => { throw new ApiHttpError(422, endpoint); },
    () => { throw new ApiHttpError(500, endpoint); },
    () => { throw new ApiHttpError(502, endpoint); },
    () => { throw new ApiHttpError(503, endpoint); },
  ];
}

// ~30% chance of a shared/groupable error on any API call
function maybeSharedFailure(endpoint: string): boolean {
  if (Math.random() < 0.30) {
    const failures = sharedApiFailures(endpoint);
    failures[Math.floor(Math.random() * failures.length)]();
  }
  return false;
}

const USERS = [
  { id: 1, name: 'Alice Chen', email: 'alice@example.com', status: 'active', role: 'Admin' },
  { id: 2, name: 'Bob Smith', email: 'bob@example.com', status: 'active', role: 'Editor' },
  { id: 3, name: 'Carol Davis', email: 'carol@example.com', status: 'inactive', role: 'Viewer' },
  { id: 4, name: 'Dan Wilson', email: 'dan@example.com', status: 'pending', role: 'Editor' },
  { id: 5, name: 'Eve Martinez', email: 'eve@example.com', status: 'active', role: 'Admin' },
];

function randomDelay(min = 200, max = 800) {
  return new Promise(resolve => setTimeout(resolve, min + Math.random() * (max - min)));
}

function shouldFail(rate = 0.35) {
  return Math.random() < rate;
}

const TRANSIENT_HTTP_STATUSES = new Set([502, 503, 504]);

async function withRetry<T>(fn: () => Promise<T>, retries = 3, baseDelayMs = 500): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const isTransient =
        (err instanceof ApiHttpError && TRANSIENT_HTTP_STATUSES.has(err.status)) ||
        err instanceof NetworkError ||
        err instanceof TimeoutError;
      if (!isTransient || attempt === retries) throw err;
      await new Promise(resolve => setTimeout(resolve, baseDelayMs * 2 ** attempt));
    }
  }
  throw lastError;
}

export async function fetchUsers() {
  return withRetry(async () => {
  await randomDelay();
  maybeSharedFailure('/api/users');

  if (shouldFail(0.3)) {
    const failures = [
      () => { throw new TypeError("Cannot read properties of undefined (reading 'map')"); },
      () => { throw new Error('500 Internal Server Error: /api/users'); },
      () => { throw new Error('Network request failed: ERR_CONNECTION_REFUSED'); },
      () => { return [{ id: 1, name: null, email: undefined, status: 'active' }]; }, // malformed data
    ];
    const fn = failures[Math.floor(Math.random() * failures.length)];
    return fn();
  }

  return [...USERS];
  });
}

export async function fetchChartData() {
  await randomDelay(300, 600);
  maybeSharedFailure('/api/analytics');

  if (shouldFail(0.3)) {
    const failures = [
      () => { throw new RangeError('Invalid array length: -1'); },
      () => { throw new Error('504 Gateway Timeout: /api/analytics'); },
      () => undefined, // returns undefined instead of data
      () => ({ labels: ['Mon', 'Tue'], values: [12, NaN, null, -Infinity, 42] }), // bad values
    ];
    return failures[Math.floor(Math.random() * failures.length)]();
  }

  return {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    values: Array.from({ length: 7 }, () => 20 + Math.floor(Math.random() * 80)),
  };
}

export async function searchItems(query: string) {
  await randomDelay(100, 400);

  if (!query) return [];
  maybeSharedFailure('/api/search');

  if (shouldFail(0.35)) {
    const failures = [
      () => { throw new URIError(`Failed to decode query: ${encodeURIComponent(query)}`); },
      () => { throw new Error('AbortError: The operation was aborted'); },
      () => {
        // Unhandled promise rejection — no catch
        return new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Search index unavailable')), 100);
        });
      },
      () => { throw new SyntaxError('Unexpected token < in JSON at position 0'); },
    ];
    return failures[Math.floor(Math.random() * failures.length)]() as never;
  }

  const items = ['Dashboard settings', 'User permissions', 'API keys', 'Webhook config', 'Billing info', 'Team members', 'Audit logs', 'Integrations'];
  return items
    .filter(item => item.toLowerCase().includes(query.toLowerCase()))
    .map(item => ({ title: item, id: Math.random().toString(36).slice(2) }));
}

export async function saveSettings(data: Record<string, string>) {
  await randomDelay(400, 1000);
  maybeSharedFailure('/api/settings');

  if (shouldFail(0.4)) {
    const failures = [
      () => { throw new Error('403 Forbidden: Insufficient permissions'); },
      () => { throw new Error('422 Unprocessable Entity: Invalid email format'); },
      () => { throw new Error('Network error: Failed to fetch'); },
      () => { throw new Error('Request timeout after 30000ms'); },
      () => {
        // Simulate a validation error with details
        const err = new Error('Validation failed') as Error & { details: Record<string, string> };
        err.details = {};
        if (data.name?.length < 2) err.details.name = 'Name must be at least 2 characters';
        if (!data.email?.includes('@')) err.details.email = 'Invalid email address';
        throw err;
      },
    ];
    failures[Math.floor(Math.random() * failures.length)]();
  }

  return { success: true, updatedAt: new Date().toISOString() };
}

// This one is used by chaos mode to trigger stack overflow
export function computeReportData(depth = 0): number {
  if (depth > 10000) return depth;
  // "Accidentally" recurse without incrementing depth sometimes
  if (Math.random() < 0.01) {
    return computeReportData(depth); // oops, same depth = infinite recursion
  }
  return computeReportData(depth + 1);
}
