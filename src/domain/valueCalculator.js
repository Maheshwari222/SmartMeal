import { BASELINE_METRICS, ORDER_STATUS } from './constants.js';

/**
 * Computes client baseline waste exposure and live simulated metrics.
 * Never fabricates savings or claims guaranteed business outcomes.
 */
export function calculateClientValueMetrics({ orders = [], targetDate }) {
  const {
    dailyBoxes,
    errorCycleDays,
    affectedBoxesPerErrorDay,
    costPerWastedBox,
    operatingDaysPerMonth,
    monthsPerYear,
  } = BASELINE_METRICS;

  // Baseline client-reported arithmetic
  const affectedDayExposure = affectedBoxesPerErrorDay * costPerWastedBox; // 15 * 80 = 1,200
  const expectedAffectedDaysPerMonth = operatingDaysPerMonth / errorCycleDays; // 30 / 20 = 1.5
  const monthlyWasteExposure = expectedAffectedDaysPerMonth * affectedDayExposure; // 1.5 * 1,200 = 1,800
  const annualWasteExposure = monthlyWasteExposure * monthsPerYear; // 1,800 * 12 = 21,600

  // Live simulated results derived directly from current orders on targetDate
  const ordersForDate = orders.filter((order) => order.orderDate === targetDate);
  const acceptedOrders = ordersForDate.filter((o) => o.status === ORDER_STATUS.ACCEPTED);
  const rejectedOrders = ordersForDate.filter((o) => o.status === ORDER_STATUS.REJECTED);
  const cancelledOrders = ordersForDate.filter((o) => o.status === ORDER_STATUS.CANCELLED);

  const lateRejectedOrders = rejectedOrders.filter((o) =>
    (o.rejectionReason || '').includes('10:00 AM')
  );
  const capacityRejectedOrders = rejectedOrders.filter((o) =>
    (o.rejectionReason || '').includes('capacity')
  );

  const acceptedBoxes = acceptedOrders.reduce((sum, o) => sum + o.quantity, 0);
  const blockedLateBoxes = lateRejectedOrders.reduce((sum, o) => sum + o.quantity, 0);
  const blockedCapacityBoxes = capacityRejectedOrders.reduce((sum, o) => sum + o.quantity, 0);
  const cancelledBoxes = cancelledOrders.reduce((sum, o) => sum + o.quantity, 0);

  return {
    baseline: {
      dailyBoxes,
      errorCycleDays,
      affectedBoxesPerErrorDay,
      costPerWastedBox,
      operatingDaysPerMonth,
      monthsPerYear,
      affectedDayExposure,
      expectedAffectedDaysPerMonth,
      monthlyWasteExposure,
      annualWasteExposure,
    },
    simulated: {
      targetDate,
      acceptedOrdersCount: acceptedOrders.length,
      acceptedBoxes,
      lateRejectedCount: lateRejectedOrders.length,
      blockedLateBoxes,
      capacityRejectedCount: capacityRejectedOrders.length,
      blockedCapacityBoxes,
      cancelledOrdersCount: cancelledOrders.length,
      cancelledBoxes,
    },
    potentialSavings: {
      // Potential upside only if counting errors and late-order confusion are fully prevented
      maxMonthlyExposureAddressed: monthlyWasteExposure,
      maxAnnualExposureAddressed: annualWasteExposure,
      // Illustrative value of blocked late/over-capacity boxes if those would otherwise be over-produced
      simulatedBlockedExposureToday:
        (blockedLateBoxes + blockedCapacityBoxes) * costPerWastedBox,
    },
  };
}
