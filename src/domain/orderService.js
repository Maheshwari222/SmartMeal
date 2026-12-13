import {
  ALLOCATION_STRATEGIES,
  DAILY_CAPACITY,
  FOOD_TYPES,
  KITCHENS,
  ORDER_STATUS,
} from './constants.js';
import { allocateKitchen } from './kitchenAllocator.js';
import { formatISTTime, getISTDateKey, isBeforeCutoff } from '../utils/clock.js';

const DUPLICATE_WINDOW_MS = 5000;

function generateOrderId(orders) {
  const nextNumber = orders.length + 1;
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SM-${String(nextNumber).padStart(3, '0')}-${randomSuffix}`;
}

function isValidDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return false;
  }
  const [year, month, day] = dateKey.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Validates and normalizes order form input.
 */
export function validateOrderInput(input, clock) {
  const officeName = typeof input?.officeName === 'string' ? input.officeName.trim() : '';
  const contactPerson =
    typeof input?.contactPerson === 'string' ? input.contactPerson.trim() : '';
  const foodType = input?.foodType;
  const rawQuantity = input?.quantity;
  const todayIST = getISTDateKey(clock.now());
  const orderDate =
    typeof input?.orderDate === 'string' && input.orderDate.trim() !== ''
      ? input.orderDate.trim()
      : todayIST;

  const fieldErrors = {};

  if (!officeName) {
    fieldErrors.officeName = 'Office name is required.';
  } else if (officeName.length > 100) {
    fieldErrors.officeName = 'Office name must be 100 characters or fewer.';
  }

  if (!contactPerson) {
    fieldErrors.contactPerson = 'Contact person is required.';
  } else if (contactPerson.length > 100) {
    fieldErrors.contactPerson = 'Contact person must be 100 characters or fewer.';
  }

  if (!FOOD_TYPES.includes(foodType)) {
    fieldErrors.foodType = 'Food type must be Veg or Non-Veg.';
  }

  // Quantity must be a strictly positive integer (reject 0, negatives, decimals, blanks)
  const quantityString = String(rawQuantity ?? '').trim();
  const parsedQuantity = Number(quantityString);
  if (
    quantityString === '' ||
    !/^\d+$/.test(quantityString) ||
    !Number.isInteger(parsedQuantity) ||
    parsedQuantity <= 0
  ) {
    fieldErrors.quantity = 'Quantity must be a positive whole number.';
  }

  if (!isValidDateKey(orderDate)) {
    fieldErrors.orderDate = 'Order date must be a valid YYYY-MM-DD date.';
  } else if (orderDate < todayIST) {
    fieldErrors.orderDate = `Orders cannot be placed for past dates (${orderDate}).`;
  }

  const firstError = Object.values(fieldErrors)[0];
  if (firstError) {
    return { valid: false, message: firstError, fieldErrors };
  }

  return {
    valid: true,
    normalized: {
      officeName,
      contactPerson,
      foodType,
      quantity: parsedQuantity,
      orderDate,
    },
  };
}

/**
 * Processes an office lunch order against validation, duplicate checks,
 * the 10:00 AM IST cutoff rule, daily 250-box capacity, and kitchen allocation.
 */
export function submitOrder({
  input,
  existingOrders = [],
  clock,
  dailyCapacity = DAILY_CAPACITY,
  allocationStrategy = ALLOCATION_STRATEGIES.ROUND_ROBIN,
  idempotencyKey = null,
}) {
  const validation = validateOrderInput(input, clock);
  if (!validation.valid) {
    return {
      ok: false,
      errorType: 'validation',
      message: validation.message,
      fieldErrors: validation.fieldErrors,
      orders: existingOrders,
    };
  }

  const now = clock.now();
  const nowIso = now.toISOString();
  const nowMs = now.getTime();
  const todayIST = getISTDateKey(now);
  const { officeName, contactPerson, foodType, quantity, orderDate } = validation.normalized;

  // Prevent duplicate submissions from accidental repeated clicks
  if (idempotencyKey) {
    const existingByKey = existingOrders.find(
      (order) => order.idempotencyKey && order.idempotencyKey === idempotencyKey
    );
    if (existingByKey) {
      return {
        ok: false,
        errorType: 'duplicate',
        message: 'Duplicate submission prevented. This order has already been submitted.',
        orders: existingOrders,
      };
    }
  }

  const recentDuplicate = existingOrders.find((order) => {
    const submittedMs = new Date(order.submittedAt).getTime();
    return (
      order.officeName.toLowerCase() === officeName.toLowerCase() &&
      order.contactPerson.toLowerCase() === contactPerson.toLowerCase() &&
      order.foodType === foodType &&
      order.quantity === quantity &&
      order.orderDate === orderDate &&
      Math.abs(nowMs - submittedMs) < DUPLICATE_WINDOW_MS
    );
  });

  if (recentDuplicate) {
    return {
      ok: false,
      errorType: 'duplicate',
      message: 'Duplicate submission prevented. Please wait before submitting an identical order.',
      orders: existingOrders,
    };
  }

  // Enforce 10:00 AM IST cutoff for same-day lunch orders
  if (orderDate === todayIST && !isBeforeCutoff(now)) {
    const rejectedOrder = {
      id: generateOrderId(existingOrders),
      officeName,
      contactPerson,
      foodType,
      quantity,
      orderDate,
      submittedAt: nowIso,
      assignedKitchen: null,
      status: ORDER_STATUS.REJECTED,
      rejectionReason: `Submitted at ${formatISTTime(now)} IST (at or after 10:00 AM IST cutoff).`,
      idempotencyKey,
    };

    return {
      ok: false,
      errorType: 'cutoff',
      message: `Order rejected: Same-day orders close strictly before 10:00 AM IST. Received at ${formatISTTime(now)} IST.`,
      order: rejectedOrder,
      orders: [...existingOrders, rejectedOrder],
    };
  }

  // Enforce daily capacity limit (only Accepted orders on that orderDate count toward capacity)
  const ordersForDate = existingOrders.filter((order) => order.orderDate === orderDate);
  const usedCapacity = ordersForDate
    .filter((order) => order.status === ORDER_STATUS.ACCEPTED)
    .reduce((sum, order) => sum + order.quantity, 0);

  const remainingCapacity = Math.max(0, dailyCapacity - usedCapacity);

  if (usedCapacity + quantity > dailyCapacity) {
    const rejectedOrder = {
      id: generateOrderId(existingOrders),
      officeName,
      contactPerson,
      foodType,
      quantity,
      orderDate,
      submittedAt: nowIso,
      assignedKitchen: null,
      status: ORDER_STATUS.REJECTED,
      rejectionReason: `Exceeds daily capacity of ${dailyCapacity} boxes (remaining: ${remainingCapacity}).`,
      idempotencyKey,
    };

    return {
      ok: false,
      errorType: 'capacity',
      message: `Order rejected: Requesting ${quantity} boxes exceeds the ${dailyCapacity}-box daily capacity (${remainingCapacity} boxes remaining for ${orderDate}).`,
      order: rejectedOrder,
      orders: [...existingOrders, rejectedOrder],
    };
  }

  // Allocate kitchen deterministically, keeping the entire order in one kitchen
  const assignedKitchen = allocateKitchen({
    existingOrdersForDate: ordersForDate,
    strategy: allocationStrategy,
  });

  const acceptedOrder = {
    id: generateOrderId(existingOrders),
    officeName,
    contactPerson,
    foodType,
    quantity,
    orderDate,
    submittedAt: nowIso,
    assignedKitchen,
    status: ORDER_STATUS.ACCEPTED,
    rejectionReason: null,
    idempotencyKey,
  };

  return {
    ok: true,
    order: acceptedOrder,
    message: `Order ${acceptedOrder.id} accepted for ${officeName} (${quantity} ${foodType}) and assigned to ${assignedKitchen}.`,
    orders: [...existingOrders, acceptedOrder],
  };
}

/**
 * Cancels an existing accepted order. Cancelled orders remain in the log
 * for audit visibility but are excluded from all kitchen totals and capacity counts.
 */
export function cancelOrder({
  orderId,
  existingOrders = [],
  reason = 'Cancelled by manager',
  clock,
}) {
  const target = existingOrders.find((order) => order.id === orderId);
  if (!target) {
    return { ok: false, message: 'Order not found.', orders: existingOrders };
  }
  if (target.status !== ORDER_STATUS.ACCEPTED) {
    return {
      ok: false,
      message: `Only accepted orders can be cancelled (current status: ${target.status}).`,
      orders: existingOrders,
    };
  }

  const updatedOrders = existingOrders.map((order) =>
    order.id === orderId
      ? {
          ...order,
          status: ORDER_STATUS.CANCELLED,
          cancelledAt: clock.now().toISOString(),
          cancellationReason: reason.trim() || 'Cancelled by manager',
        }
      : order
  );

  return {
    ok: true,
    message: `Order ${orderId} for ${target.officeName} has been cancelled.`,
    orders: updatedOrders,
  };
}

/**
 * Aggregates all dashboard and kitchen metrics strictly for a single orderDate.
 * Orders on different dates are never mixed.
 * Cancelled and Rejected orders are excluded from box totals and remaining capacity.
 */
export function calculateDashboardSummary({
  orders = [],
  targetDate,
  dailyCapacity = DAILY_CAPACITY,
}) {
  const ordersForDate = orders.filter((order) => order.orderDate === targetDate);

  const acceptedOrders = ordersForDate.filter(
    (order) => order.status === ORDER_STATUS.ACCEPTED
  );
  const rejectedOrders = ordersForDate.filter(
    (order) => order.status === ORDER_STATUS.REJECTED
  );
  const cancelledOrders = ordersForDate.filter(
    (order) => order.status === ORDER_STATUS.CANCELLED
  );

  let totalAcceptedBoxes = 0;
  let totalVegBoxes = 0;
  let totalNonVegBoxes = 0;

  const kitchens = {
    [KITCHENS[0]]: { totalBoxes: 0, vegBoxes: 0, nonVegBoxes: 0, orderCount: 0, orders: [] },
    [KITCHENS[1]]: { totalBoxes: 0, vegBoxes: 0, nonVegBoxes: 0, orderCount: 0, orders: [] },
  };

  for (const order of acceptedOrders) {
    totalAcceptedBoxes += order.quantity;
    if (order.foodType === 'Veg') {
      totalVegBoxes += order.quantity;
    } else if (order.foodType === 'Non-Veg') {
      totalNonVegBoxes += order.quantity;
    }

    const kitchenBucket = kitchens[order.assignedKitchen];
    if (kitchenBucket) {
      kitchenBucket.totalBoxes += order.quantity;
      if (order.foodType === 'Veg') {
        kitchenBucket.vegBoxes += order.quantity;
      } else if (order.foodType === 'Non-Veg') {
        kitchenBucket.nonVegBoxes += order.quantity;
      }
      kitchenBucket.orderCount += 1;
      kitchenBucket.orders.push(order);
    }
  }

  const remainingCapacity = Math.max(0, dailyCapacity - totalAcceptedBoxes);
  const capacityUtilizationPct = Math.min(
    100,
    Math.round((totalAcceptedBoxes / dailyCapacity) * 100)
  );

  return {
    targetDate,
    dailyCapacity,
    totalOrdersCount: ordersForDate.length,
    acceptedOrdersCount: acceptedOrders.length,
    rejectedOrdersCount: rejectedOrders.length,
    cancelledOrdersCount: cancelledOrders.length,
    totalAcceptedBoxes,
    totalVegBoxes,
    totalNonVegBoxes,
    remainingCapacity,
    isCapacityFull: remainingCapacity === 0,
    capacityUtilizationPct,
    kitchens,
    ordersForDate,
  };
}
