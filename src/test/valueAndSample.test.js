import { describe, expect, it } from 'vitest';
import { createSampleOrders } from '../data/sampleData.js';
import { calculateDashboardSummary } from '../domain/orderService.js';
import { calculateClientValueMetrics } from '../domain/valueCalculator.js';

describe('Sample Data & Client Value Calculations', () => {
  const TARGET_DATE = '2026-12-10';

  it('seeds the exact 5 sample order lines with Law College rejected at 10:04 AM', () => {
    const sampleOrders = createSampleOrders(TARGET_DATE);
    expect(sampleOrders).toHaveLength(5);

    const summary = calculateDashboardSummary({
      orders: sampleOrders,
      targetDate: TARGET_DATE,
    });

    expect(summary.acceptedOrdersCount).toBe(4);
    expect(summary.rejectedOrdersCount).toBe(1);
    expect(summary.totalAcceptedBoxes).toBe(105);
    expect(summary.totalVegBoxes).toBe(85);
    expect(summary.totalNonVegBoxes).toBe(20);
    expect(summary.remainingCapacity).toBe(145);

    const lawCollege = sampleOrders.find((o) => o.officeName === 'Law College Office');
    expect(lawCollege.status).toBe('Rejected');
    expect(lawCollege.assignedKitchen).toBeNull();
  });

  it('computes the exact client baseline waste exposure arithmetic', () => {
    const sampleOrders = createSampleOrders(TARGET_DATE);
    const metrics = calculateClientValueMetrics({
      orders: sampleOrders,
      targetDate: TARGET_DATE,
    });

    expect(metrics.baseline.affectedDayExposure).toBe(1200);
    expect(metrics.baseline.expectedAffectedDaysPerMonth).toBe(1.5);
    expect(metrics.baseline.monthlyWasteExposure).toBe(1800);
    expect(metrics.baseline.annualWasteExposure).toBe(21600);

    expect(metrics.simulated.acceptedBoxes).toBe(105);
    expect(metrics.simulated.lateRejectedCount).toBe(1);
    expect(metrics.simulated.blockedLateBoxes).toBe(10);
    expect(metrics.potentialSavings.simulatedBlockedExposureToday).toBe(800);
  });
});
