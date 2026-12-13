import { describe, expect, it } from 'vitest';
import {
  calculateDashboardSummary,
  cancelOrder,
  submitOrder,
} from '../domain/orderService.js';
import { ALLOCATION_STRATEGIES, APP_MODES, ORDER_STATUS } from '../domain/constants.js';
import { loadOrdersForMode } from '../utils/storage.js';
import {
  buildISTTimestamp,
  createFixedClock,
  getISTDateKey,
  getISTTimeParts,
  isBeforeCutoff,
} from '../utils/clock.js';

const DATE_TODAY = '2026-12-10';
const DATE_TOMORROW = '2026-12-11';

describe('Asia/Kolkata (IST) clock & cutoff logic', () => {
  it('consistently interprets UTC timestamps in Asia/Kolkata regardless of local timezone', () => {
    // 04:29 UTC === 09:59 IST (UTC+5:30)
    const utcBeforeCutoff = new Date('2026-12-10T04:29:00.000Z');
    const partsBefore = getISTTimeParts(utcBeforeCutoff);
    expect(partsBefore.hour).toBe(9);
    expect(partsBefore.minute).toBe(59);
    expect(getISTDateKey(utcBeforeCutoff)).toBe('2026-12-10');
    expect(isBeforeCutoff(utcBeforeCutoff)).toBe(true);

    // 04:30 UTC === 10:00 IST (UTC+5:30)
    const utcAtCutoff = new Date('2026-12-10T04:30:00.000Z');
    const partsAt = getISTTimeParts(utcAtCutoff);
    expect(partsAt.hour).toBe(10);
    expect(partsAt.minute).toBe(0);
    expect(isBeforeCutoff(utcAtCutoff)).toBe(false);
  });

  it('1. accepts an order submitted strictly before 10:00 AM IST (09:59 AM)', () => {
    const clock = createFixedClock(buildISTTimestamp(DATE_TODAY, 9, 59));
    const result = submitOrder({
      input: {
        officeName: 'Infosys Mysuru Gate 2',
        contactPerson: 'Suresh Nair',
        foodType: 'Veg',
        quantity: 25,
        orderDate: DATE_TODAY,
      },
      existingOrders: [],
      clock,
    });

    expect(result.ok).toBe(true);
    expect(result.order.status).toBe(ORDER_STATUS.ACCEPTED);
    expect(result.order.assignedKitchen).toBe('Kitchen A');
  });

  it('2. rejects an order submitted exactly at 10:00 AM IST', () => {
    const clock = createFixedClock(buildISTTimestamp(DATE_TODAY, 10, 0));
    const result = submitOrder({
      input: {
        officeName: 'Law College Office',
        contactPerson: 'Prof. Ramesh',
        foodType: 'Non-Veg',
        quantity: 10,
        orderDate: DATE_TODAY,
      },
      existingOrders: [],
      clock,
    });

    expect(result.ok).toBe(false);
    expect(result.errorType).toBe('cutoff');
    expect(result.order.status).toBe(ORDER_STATUS.REJECTED);
    expect(result.order.assignedKitchen).toBeNull();
  });

  it('3. rejects an order submitted after 10:00 AM IST (10:01 AM)', () => {
    const clock = createFixedClock(buildISTTimestamp(DATE_TODAY, 10, 1));
    const result = submitOrder({
      input: {
        officeName: 'Tech Park Annex',
        contactPerson: 'Priya Menon',
        foodType: 'Veg',
        quantity: 12,
        orderDate: DATE_TODAY,
      },
      existingOrders: [],
      clock,
    });

    expect(result.ok).toBe(false);
    expect(result.errorType).toBe('cutoff');
    expect(result.order.status).toBe(ORDER_STATUS.REJECTED);
  });
});

describe('Validation & duplicate protection', () => {
  it('4. rejects zero, negative, decimal, empty, and non-numeric quantities', () => {
    const clock = createFixedClock(buildISTTimestamp(DATE_TODAY, 9, 0));
    const invalidQuantities = [0, -5, 12.5, '', '   ', 'abc'];

    for (const badQty of invalidQuantities) {
      const result = submitOrder({
        input: {
          officeName: 'Test Office',
          contactPerson: 'Test User',
          foodType: 'Veg',
          quantity: badQty,
          orderDate: DATE_TODAY,
        },
        existingOrders: [],
        clock,
      });
      expect(result.ok).toBe(false);
      expect(result.errorType).toBe('validation');
      expect(result.orders).toHaveLength(0);
    }
  });

  it('prevents duplicate submissions with matching idempotency key or rapid double click', () => {
    const clock = createFixedClock(buildISTTimestamp(DATE_TODAY, 9, 15));
    const first = submitOrder({
      input: {
        officeName: 'Apex Solutions',
        contactPerson: 'Kiran',
        foodType: 'Veg',
        quantity: 20,
        orderDate: DATE_TODAY,
      },
      existingOrders: [],
      clock,
      idempotencyKey: 'click-1',
    });

    expect(first.ok).toBe(true);

    const secondSameKey = submitOrder({
      input: {
        officeName: 'Apex Solutions',
        contactPerson: 'Kiran',
        foodType: 'Veg',
        quantity: 20,
        orderDate: DATE_TODAY,
      },
      existingOrders: first.orders,
      clock,
      idempotencyKey: 'click-1',
    });

    expect(secondSameKey.ok).toBe(false);
    expect(secondSameKey.errorType).toBe('duplicate');
    expect(secondSameKey.orders).toHaveLength(1);
  });
});

describe('Totals, Kitchen Allocation, Cancellation, Capacity, and Date Isolation', () => {
  function seedMultipleOrders() {
    let orders = [];
    const entries = [
      { office: 'Hospital Admin', contact: 'Kavitha', foodType: 'Veg', qty: 30, min: 40 },
      { office: 'Hebbal Software', contact: 'Arjun', foodType: 'Veg', qty: 40, min: 45 },
      { office: 'Hebbal Software', contact: 'Arjun', foodType: 'Non-Veg', qty: 20, min: 46 },
      { office: 'Saraswathipuram Bank', contact: 'Meenakshi', foodType: 'Veg', qty: 15, min: 50 },
    ];

    for (const item of entries) {
      const clock = createFixedClock(buildISTTimestamp(DATE_TODAY, 8, item.min));
      const res = submitOrder({
        input: {
          officeName: item.office,
          contactPerson: item.contact,
          foodType: item.foodType,
          quantity: item.qty,
          orderDate: DATE_TODAY,
        },
        existingOrders: orders,
        clock,
        allocationStrategy: ALLOCATION_STRATEGIES.ROUND_ROBIN,
      });
      orders = res.orders;
    }
    return orders;
  }

  it('5 & 6. calculates Veg and Non-Veg totals accurately', () => {
    const orders = seedMultipleOrders();
    const summary = calculateDashboardSummary({ orders, targetDate: DATE_TODAY });

    expect(summary.totalVegBoxes).toBe(85); // 30 + 40 + 15
    expect(summary.totalNonVegBoxes).toBe(20);
    expect(summary.totalAcceptedBoxes).toBe(105);
    expect(summary.remainingCapacity).toBe(145);
  });

  it('7. computes round-robin kitchen-wise allocation totals accurately without splitting orders', () => {
    const orders = seedMultipleOrders();
    const summary = calculateDashboardSummary({ orders, targetDate: DATE_TODAY });

    // Order 1 (30 Veg) -> Kitchen A
    // Order 2 (40 Veg) -> Kitchen B
    // Order 3 (20 Non-Veg) -> Kitchen A
    // Order 4 (15 Veg) -> Kitchen B
    expect(summary.kitchens['Kitchen A'].totalBoxes).toBe(50);
    expect(summary.kitchens['Kitchen A'].vegBoxes).toBe(30);
    expect(summary.kitchens['Kitchen A'].nonVegBoxes).toBe(20);
    expect(summary.kitchens['Kitchen A'].orderCount).toBe(2);

    expect(summary.kitchens['Kitchen B'].totalBoxes).toBe(55);
    expect(summary.kitchens['Kitchen B'].vegBoxes).toBe(55);
    expect(summary.kitchens['Kitchen B'].nonVegBoxes).toBe(0);
    expect(summary.kitchens['Kitchen B'].orderCount).toBe(2);
  });

  it('8. excludes cancelled orders from kitchen totals, veg/non-veg counts, and capacity', () => {
    const orders = seedMultipleOrders();
    const orderToCancel = orders[1]; // Hebbal Software 40 Veg on Kitchen B
    const clock = createFixedClock(buildISTTimestamp(DATE_TODAY, 9, 55));

    const cancelRes = cancelOrder({
      orderId: orderToCancel.id,
      existingOrders: orders,
      reason: 'Office closed',
      clock,
    });

    expect(cancelRes.ok).toBe(true);

    const summary = calculateDashboardSummary({
      orders: cancelRes.orders,
      targetDate: DATE_TODAY,
    });

    expect(summary.acceptedOrdersCount).toBe(3);
    expect(summary.cancelledOrdersCount).toBe(1);
    expect(summary.totalAcceptedBoxes).toBe(65); // 105 - 40
    expect(summary.totalVegBoxes).toBe(45); // 85 - 40
    expect(summary.remainingCapacity).toBe(185); // 250 - 65
    expect(summary.kitchens['Kitchen B'].totalBoxes).toBe(15); // 55 - 40
  });

  it('9. enforces the 250-box daily capacity limit and rejects overflow orders', () => {
    const clock1 = createFixedClock(buildISTTimestamp(DATE_TODAY, 9, 0));
    const first = submitOrder({
      input: {
        officeName: 'Large Campus A',
        contactPerson: 'Ravi',
        foodType: 'Veg',
        quantity: 220,
        orderDate: DATE_TODAY,
      },
      existingOrders: [],
      clock: clock1,
    });
    expect(first.ok).toBe(true);

    const clock2 = createFixedClock(buildISTTimestamp(DATE_TODAY, 9, 10));
    const overflow = submitOrder({
      input: {
        officeName: 'Overflow Office B',
        contactPerson: 'Sita',
        foodType: 'Non-Veg',
        quantity: 31,
        orderDate: DATE_TODAY,
      },
      existingOrders: first.orders,
      clock: clock2,
    });

    expect(overflow.ok).toBe(false);
    expect(overflow.errorType).toBe('capacity');
    expect(overflow.order.status).toBe(ORDER_STATUS.REJECTED);

    // Exactly remaining 30 boxes should still succeed
    const clock3 = createFixedClock(buildISTTimestamp(DATE_TODAY, 9, 12));
    const exactFit = submitOrder({
      input: {
        officeName: 'Exact Fit Office C',
        contactPerson: 'Mohan',
        foodType: 'Non-Veg',
        quantity: 30,
        orderDate: DATE_TODAY,
      },
      existingOrders: overflow.orders,
      clock: clock3,
    });

    expect(exactFit.ok).toBe(true);
    const summary = calculateDashboardSummary({
      orders: exactFit.orders,
      targetDate: DATE_TODAY,
    });
    expect(summary.totalAcceptedBoxes).toBe(250);
    expect(summary.remainingCapacity).toBe(0);
    expect(summary.isCapacityFull).toBe(true);
  });

  it('10. keeps orders on different dates completely isolated', () => {
    const clockDay1 = createFixedClock(buildISTTimestamp(DATE_TODAY, 9, 0));
    const day1Order = submitOrder({
      input: {
        officeName: 'Day 1 Office',
        contactPerson: 'Anil',
        foodType: 'Veg',
        quantity: 200,
        orderDate: DATE_TODAY,
      },
      existingOrders: [],
      clock: clockDay1,
    });

    const clockDay2 = createFixedClock(buildISTTimestamp(DATE_TOMORROW, 9, 0));
    const day2Order = submitOrder({
      input: {
        officeName: 'Day 2 Office',
        contactPerson: 'Deepa',
        foodType: 'Non-Veg',
        quantity: 100,
        orderDate: DATE_TOMORROW,
      },
      existingOrders: day1Order.orders,
      clock: clockDay2,
    });

    expect(day2Order.ok).toBe(true);

    const summaryDay1 = calculateDashboardSummary({
      orders: day2Order.orders,
      targetDate: DATE_TODAY,
    });
    const summaryDay2 = calculateDashboardSummary({
      orders: day2Order.orders,
      targetDate: DATE_TOMORROW,
    });

    expect(summaryDay1.totalAcceptedBoxes).toBe(200);
    expect(summaryDay1.totalVegBoxes).toBe(200);
    expect(summaryDay1.totalNonVegBoxes).toBe(0);
    expect(summaryDay1.remainingCapacity).toBe(50);

    expect(summaryDay2.totalAcceptedBoxes).toBe(100);
    expect(summaryDay2.totalVegBoxes).toBe(0);
    expect(summaryDay2.totalNonVegBoxes).toBe(100);
    expect(summaryDay2.remainingCapacity).toBe(150);
  });

  it('supports least-loaded kitchen allocation strategy for balancing large orders', () => {
    const clock1 = createFixedClock(buildISTTimestamp(DATE_TODAY, 8, 30));
    const first = submitOrder({
      input: {
        officeName: 'Large Office',
        contactPerson: 'Hari',
        foodType: 'Veg',
        quantity: 90,
        orderDate: DATE_TODAY,
      },
      existingOrders: [],
      clock: clock1,
      allocationStrategy: ALLOCATION_STRATEGIES.LEAST_LOADED,
    });
    expect(first.order.assignedKitchen).toBe('Kitchen A');

    const clock2 = createFixedClock(buildISTTimestamp(DATE_TODAY, 8, 35));
    const second = submitOrder({
      input: {
        officeName: 'Small Office 1',
        contactPerson: 'Geetha',
        foodType: 'Veg',
        quantity: 10,
        orderDate: DATE_TODAY,
      },
      existingOrders: first.orders,
      clock: clock2,
      allocationStrategy: ALLOCATION_STRATEGIES.LEAST_LOADED,
    });
    expect(second.order.assignedKitchen).toBe('Kitchen B');

    // Kitchen A has 90, Kitchen B has 10 -> next order should still go to Kitchen B
    const clock3 = createFixedClock(buildISTTimestamp(DATE_TODAY, 8, 40));
    const third = submitOrder({
      input: {
        officeName: 'Small Office 2',
        contactPerson: 'Vinay',
        foodType: 'Non-Veg',
        quantity: 15,
        orderDate: DATE_TODAY,
      },
      existingOrders: second.orders,
      clock: clock3,
      allocationStrategy: ALLOCATION_STRATEGIES.LEAST_LOADED,
    });
    expect(third.order.assignedKitchen).toBe('Kitchen B');
  });

  it('ignores corrupted or invalid order entries in localStorage safely', () => {
    window.localStorage.setItem(
      'smartmeal_live_orders_v1',
      JSON.stringify([
        { id: 'broken-record' },
        {
          id: 'SM-001-TEST',
          officeName: 'Valid Office',
          contactPerson: 'Maya',
          foodType: 'Veg',
          quantity: 12,
          orderDate: DATE_TODAY,
          submittedAt: buildISTTimestamp(DATE_TODAY, 9, 0),
          assignedKitchen: 'Kitchen A',
          status: ORDER_STATUS.ACCEPTED,
        },
      ])
    );

    const loaded = loadOrdersForMode(APP_MODES.LIVE);
    expect(loaded).toHaveLength(1);
    expect(loaded[0].officeName).toBe('Valid Office');
  });
});
