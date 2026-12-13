import {
  ALLOCATION_STRATEGIES,
  APP_MODES,
  FOOD_TYPES,
  ORDER_STATUS,
} from '../domain/constants.js';

const STORAGE_KEYS = {
  MODE: 'smartmeal_mode_v1',
  LIVE_ORDERS: 'smartmeal_live_orders_v1',
  SAMPLE_ORDERS: 'smartmeal_sample_orders_v1',
  STRATEGY: 'smartmeal_allocation_strategy_v1',
};

const VALID_STATUSES = new Set(Object.values(ORDER_STATUS));

function isValidStoredOrder(item) {
  return (
    item !== null &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    typeof item.officeName === 'string' &&
    typeof item.contactPerson === 'string' &&
    FOOD_TYPES.includes(item.foodType) &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    typeof item.orderDate === 'string' &&
    typeof item.submittedAt === 'string' &&
    VALID_STATUSES.has(item.status)
  );
}

function safeReadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function loadAppMode() {
  try {
    const mode = window.localStorage.getItem(STORAGE_KEYS.MODE);
    return mode === APP_MODES.LIVE ? APP_MODES.LIVE : APP_MODES.SAMPLE;
  } catch {
    return APP_MODES.SAMPLE;
  }
}

export function saveAppMode(mode) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.MODE, mode);
  } catch {
    // Ignore storage errors
  }
}

export function loadAllocationStrategy() {
  try {
    const strategy = window.localStorage.getItem(STORAGE_KEYS.STRATEGY);
    return strategy === ALLOCATION_STRATEGIES.LEAST_LOADED
      ? ALLOCATION_STRATEGIES.LEAST_LOADED
      : ALLOCATION_STRATEGIES.ROUND_ROBIN;
  } catch {
    return ALLOCATION_STRATEGIES.ROUND_ROBIN;
  }
}

export function saveAllocationStrategy(strategy) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.STRATEGY, strategy);
  } catch {
    // Ignore storage errors
  }
}

export function loadOrdersForMode(mode) {
  const key =
    mode === APP_MODES.LIVE ? STORAGE_KEYS.LIVE_ORDERS : STORAGE_KEYS.SAMPLE_ORDERS;
  const parsed = safeReadJSON(key, null);
  if (!Array.isArray(parsed)) return null;
  return parsed.filter(isValidStoredOrder);
}

export function saveOrdersForMode(mode, orders) {
  const key =
    mode === APP_MODES.LIVE ? STORAGE_KEYS.LIVE_ORDERS : STORAGE_KEYS.SAMPLE_ORDERS;
  safeWriteJSON(key, orders);
}
