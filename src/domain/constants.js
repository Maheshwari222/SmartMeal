export const DAILY_CAPACITY = 250;

export const CUTOFF_HOUR_IST = 10;
export const CUTOFF_MINUTE_IST = 0;

export const KITCHENS = ['Kitchen A', 'Kitchen B'];

export const FOOD_TYPES = ['Veg', 'Non-Veg'];

export const ORDER_STATUS = {
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export const ALLOCATION_STRATEGIES = {
  ROUND_ROBIN: 'round-robin',
  LEAST_LOADED: 'least-loaded',
};

export const APP_MODES = {
  SAMPLE: 'sample',
  LIVE: 'live',
};

export const BASELINE_METRICS = {
  dailyBoxes: 250,
  errorCycleDays: 20,
  affectedBoxesPerErrorDay: 15,
  costPerWastedBox: 80,
  operatingDaysPerMonth: 30,
  monthsPerYear: 12,
};
