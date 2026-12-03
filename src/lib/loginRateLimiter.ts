// Frontend Token Bucket Rate Limiter for Login Attempts
// Strictly enforces max 5 tokens, -1 token per login attempt, +1 token every 30s (capped at 5).
// When tokens reach 0, blocks Firebase/Firestore login calls with "Error 440" (no countdown text).

export const LOGIN_BUCKET_CAPACITY = 5;
export const LOGIN_BUCKET_REFILL_MS = 30_000;
export const LOGIN_ERROR_440 = 'Error 440';

const STORAGE_KEY = 'fun_login_token_bucket_v1';

export interface TokenBucketState {
  tokens: number;
  lastRefillAt: number;
}

export interface LoginTokenConsumeResult {
  allowed: boolean;
  tokensRemaining: number;
  errorMessage: string | null;
}

let inMemoryBucket: TokenBucketState | null = null;

function clampTokens(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return LOGIN_BUCKET_CAPACITY;
  }
  return Math.max(0, Math.min(LOGIN_BUCKET_CAPACITY, Math.floor(value)));
}

function loadBucket(now: number): TokenBucketState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TokenBucketState>;
      const tokens = clampTokens(parsed?.tokens);
      const rawTs = parsed?.lastRefillAt;
      const lastRefillAt =
        typeof rawTs === 'number' && Number.isFinite(rawTs) && rawTs <= now
          ? rawTs
          : now;
      const state = { tokens, lastRefillAt };
      inMemoryBucket = state;
      return state;
    }
  } catch {
    // Fallback to in-memory bucket if localStorage is unavailable or corrupt
  }

  if (inMemoryBucket) {
    return {
      tokens: clampTokens(inMemoryBucket.tokens),
      lastRefillAt:
        Number.isFinite(inMemoryBucket.lastRefillAt) && inMemoryBucket.lastRefillAt <= now
          ? inMemoryBucket.lastRefillAt
          : now,
    };
  }

  const initial: TokenBucketState = {
    tokens: LOGIN_BUCKET_CAPACITY,
    lastRefillAt: now,
  };
  inMemoryBucket = initial;
  return initial;
}

function saveBucket(state: TokenBucketState): void {
  const safeState: TokenBucketState = {
    tokens: clampTokens(state.tokens),
    lastRefillAt: Number.isFinite(state.lastRefillAt) ? state.lastRefillAt : Date.now(),
  };
  inMemoryBucket = safeState;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
  } catch {
    // Ignore storage write failures and rely on in-memory bucket
  }
}

export function computeRefilledBucket(
  state: TokenBucketState,
  now: number = Date.now()
): TokenBucketState {
  const currentTokens = clampTokens(state.tokens);

  // Full bucket starts/stays capped at LOGIN_BUCKET_CAPACITY (never exceeds 5)
  if (currentTokens >= LOGIN_BUCKET_CAPACITY) {
    return {
      tokens: LOGIN_BUCKET_CAPACITY,
      lastRefillAt: now,
    };
  }

  const elapsedMs = Math.max(0, now - state.lastRefillAt);
  const tokensToAdd = Math.floor(elapsedMs / LOGIN_BUCKET_REFILL_MS);

  if (tokensToAdd <= 0) {
    return {
      tokens: currentTokens,
      lastRefillAt: state.lastRefillAt,
    };
  }

  const nextTokens = Math.min(LOGIN_BUCKET_CAPACITY, currentTokens + tokensToAdd);
  const nextLastRefillAt =
    nextTokens >= LOGIN_BUCKET_CAPACITY
      ? now
      : state.lastRefillAt + tokensToAdd * LOGIN_BUCKET_REFILL_MS;

  return {
    tokens: nextTokens,
    lastRefillAt: nextLastRefillAt,
  };
}

/**
 * Inspects current bucket state after applying any elapsed 30s refills, without consuming a token.
 */
export function peekLoginTokenBucket(now: number = Date.now()): TokenBucketState {
  const refilled = computeRefilledBucket(loadBucket(now), now);
  saveBucket(refilled);
  return refilled;
}

/**
 * Returns true if at least 1 token is currently available (including elapsed 30s refills).
 */
export function hasAvailableLoginToken(now: number = Date.now()): boolean {
  return peekLoginTokenBucket(now).tokens >= 1;
}

/**
 * Consumes 1 token strictly before making any Firebase/Firestore login call.
 * Returns { allowed: false, tokensRemaining: 0, errorMessage: 'Error 440' } when empty.
 */
export function consumeLoginToken(now: number = Date.now()): LoginTokenConsumeResult {
  const refilled = computeRefilledBucket(loadBucket(now), now);

  if (refilled.tokens <= 0) {
    saveBucket({
      tokens: 0,
      lastRefillAt: refilled.lastRefillAt,
    });
    return {
      allowed: false,
      tokensRemaining: 0,
      errorMessage: LOGIN_ERROR_440,
    };
  }

  const nextTokens = Math.max(0, Math.min(LOGIN_BUCKET_CAPACITY, refilled.tokens - 1));
  // Anchor refill clock to `now` when dropping from full (5 -> 4); otherwise preserve partial interval
  const nextLastRefillAt =
    refilled.tokens >= LOGIN_BUCKET_CAPACITY ? now : refilled.lastRefillAt;

  saveBucket({
    tokens: nextTokens,
    lastRefillAt: nextLastRefillAt,
  });

  return {
    allowed: true,
    tokensRemaining: nextTokens,
    errorMessage: null,
  };
}
