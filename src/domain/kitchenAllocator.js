import { ALLOCATION_STRATEGIES, KITCHENS, ORDER_STATUS } from './constants.js';

/**
 * Deterministically assigns an accepted order to Kitchen A or Kitchen B.
 * Each order is kept intact (never split across kitchens).
 *
 * Default strategy ('round-robin'):
 *   Alternates Kitchen A -> Kitchen B -> Kitchen A based on how many orders on that
 *   date have already been assigned a kitchen (Accepted or Cancelled), so cancelling
 *   an earlier order never shifts existing kitchen assignments.
 *
 * Optional strategy ('least-loaded'):
 *   Assigns to the kitchen with fewer currently active (Accepted) boxes on that date.
 */
export function allocateKitchen({
  existingOrdersForDate,
  strategy = ALLOCATION_STRATEGIES.ROUND_ROBIN,
}) {
  if (strategy === ALLOCATION_STRATEGIES.LEAST_LOADED) {
    const loads = {
      [KITCHENS[0]]: 0,
      [KITCHENS[1]]: 0,
    };

    for (const order of existingOrdersForDate) {
      if (order.status === ORDER_STATUS.ACCEPTED && order.assignedKitchen in loads) {
        loads[order.assignedKitchen] += order.quantity;
      }
    }

    return loads[KITCHENS[0]] <= loads[KITCHENS[1]] ? KITCHENS[0] : KITCHENS[1];
  }

  // Default: deterministic round-robin based on prior assigned orders for that date
  const previouslyAssignedCount = existingOrdersForDate.filter(
    (order) => order.assignedKitchen !== null && order.assignedKitchen !== undefined
  ).length;

  return KITCHENS[previouslyAssignedCount % KITCHENS.length];
}
