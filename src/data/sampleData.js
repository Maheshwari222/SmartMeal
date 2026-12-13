import { ALLOCATION_STRATEGIES } from '../domain/constants.js';
import { buildISTTimestamp, createFixedClock } from '../utils/clock.js';
import { submitOrder } from '../domain/orderService.js';

/**
 * Generates the official sprint-demo sample dataset for a given YYYY-MM-DD date:
 * 1. Hospital Admin: 30 Veg, 8:40 AM
 * 2. Hebbal Software Office: 40 Veg and 20 Non-Veg (separate order lines), 9:12 AM
 * 3. Saraswathipuram Bank Branch: 15 Veg, 9:58 AM
 * 4. Law College Office: 10 Non-Veg, 10:04 AM (rejected)
 */
export function createSampleOrders(
  dateKey,
  allocationStrategy = ALLOCATION_STRATEGIES.ROUND_ROBIN
) {
  const sampleSpecs = [
    {
      officeName: 'Hospital Admin',
      contactPerson: 'Dr. Kavitha Rao',
      foodType: 'Veg',
      quantity: 30,
      hour: 8,
      minute: 40,
      key: 'sample-hospital-veg',
    },
    {
      officeName: 'Hebbal Software Office',
      contactPerson: 'Arjun Deshmukh',
      foodType: 'Veg',
      quantity: 40,
      hour: 9,
      minute: 12,
      key: 'sample-hebbal-veg',
    },
    {
      officeName: 'Hebbal Software Office',
      contactPerson: 'Arjun Deshmukh',
      foodType: 'Non-Veg',
      quantity: 20,
      hour: 9,
      minute: 12,
      key: 'sample-hebbal-nonveg',
    },
    {
      officeName: 'Saraswathipuram Bank Branch',
      contactPerson: 'Meenakshi Iyer',
      foodType: 'Veg',
      quantity: 15,
      hour: 9,
      minute: 58,
      key: 'sample-bank-veg',
    },
    {
      officeName: 'Law College Office',
      contactPerson: 'Prof. Ramesh Gowda',
      foodType: 'Non-Veg',
      quantity: 10,
      hour: 10,
      minute: 4,
      key: 'sample-law-nonveg',
    },
  ];

  let orders = [];
  for (const spec of sampleSpecs) {
    const clock = createFixedClock(buildISTTimestamp(dateKey, spec.hour, spec.minute));
    const result = submitOrder({
      input: {
        officeName: spec.officeName,
        contactPerson: spec.contactPerson,
        foodType: spec.foodType,
        quantity: spec.quantity,
        orderDate: dateKey,
      },
      existingOrders: orders,
      clock,
      allocationStrategy,
      idempotencyKey: spec.key,
    });
    orders = result.orders;
  }

  return orders;
}
