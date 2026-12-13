import React from 'react';
import { Calculator, Activity, ShieldCheck, Info, FileSpreadsheet, ArrowRight } from 'lucide-react';
import { formatDateKeyLabel } from '../utils/clock.js';

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

const WORKFLOW_SOLUTIONS = [
  {
    problem: 'Late WhatsApp orders after 10:00 AM',
    solution: 'Automatic 10:00 AM IST cutoff enforcement (Asia/Kolkata)',
  },
  {
    problem: 'Accidental duplicate messages & repeat clicks',
    solution: 'Idempotency key & 5-second duplicate submission guard',
  },
  {
    problem: 'Manual Veg / Non-Veg tallying errors',
    solution: 'Deterministic automated calculation across active order lines',
  },
  {
    problem: 'Phone-call confusion between two kitchens',
    solution: 'Whole-order routing to Kitchen A & Kitchen B + Kitchen Display',
  },
  {
    problem: 'Over-booking beyond 250 daily boxes',
    solution: 'Real-time 250-box daily capacity guard with remaining count',
  },
  {
    problem: 'Prep & dispatch delays from mid-morning changes',
    solution: 'Audited cancellations excluded immediately from prep & capacity',
  },
];

export function BusinessImpact({ metrics, selectedDate, onDateChange }) {
  const { baseline, simulated, potentialSavings } = metrics;

  return (
    <section aria-labelledby="impact-heading">
      <div className="page-header">
        <div>
          <h2 id="impact-heading" className="page-title">
            Client Value &amp; Business Impact
          </h2>
          <p className="page-description">
            Transparent evaluation separating Annapoorna Tiffin Centre&apos;s baseline problem,
            simulated SmartMeal order results, illustrative financial exposure, and explicit
            calculation assumptions for <strong>{formatDateKeyLabel(selectedDate)}</strong>.
          </p>
        </div>

        <div className="form-field" style={{ minWidth: 165 }}>
          <label className="form-label" htmlFor="impact-date" style={{ fontSize: '0.75rem' }}>
            Simulation Date
          </label>
          <input
            id="impact-date"
            type="date"
            className="form-input tabular-nums"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
          />
        </div>
      </div>

      <div className="alert alert-info" role="note">
        <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Evaluation Disclosure:</strong> Historical audited error logs are not available;
          baseline figures reflect client-reported operational averages. Potential financial values
          are <strong>illustrative estimates only</strong> (not guaranteed savings or verified
          post-deployment financial results). SmartMeal currently runs on browser{' '}
          <code>localStorage</code> without a shared multi-device backend.
        </div>
      </div>

      <div className="kpi-grid" style={{ marginBottom: '1.25rem' }}>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Baseline Exposure / Error Day</span>
          </div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--nonveg-fg)' }}>
            {formatINR(baseline.affectedDayExposure)}
          </div>
          <div className="kpi-sub">15 boxes × ₹80 per box (1 in 20 days)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Illustrative Monthly Exposure</span>
          </div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--nonveg-fg)' }}>
            {formatINR(baseline.monthlyWasteExposure)}
          </div>
          <div className="kpi-sub">30 operating days ÷ 20 = 1.5 error days/mo</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Illustrative Annual Exposure</span>
          </div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--nonveg-fg)' }}>
            {formatINR(baseline.annualWasteExposure)}
          </div>
          <div className="kpi-sub">₹1,800/month × 12 months</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Simulated Blocked Exposure Today</span>
          </div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--veg-fg)' }}>
            {formatINR(potentialSavings.simulatedBlockedExposureToday)}
          </div>
          <div className="kpi-sub">
            {simulated.blockedLateBoxes + simulated.blockedCapacityBoxes} blocked boxes × ₹80 (in-app)
          </div>
        </div>
      </div>

      <div className="two-col-grid" style={{ marginBottom: '1rem' }}>
        {/* 1. Baseline Business Problem */}
        <article className="card" style={{ borderTop: '4px solid var(--brand-primary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
            <Calculator size={18} color="var(--brand-primary)" aria-hidden="true" />
            <h3 className="card-title" style={{ margin: 0 }}>
              1. Baseline Business Problem
            </h3>
          </div>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Client-reported manual workflow (WhatsApp messages + phone calls across two kitchens):
          </p>

          <ul className="arithmetic-list">
            <li>
              <span>Daily production scale</span>
              <strong className="tabular-nums">{baseline.dailyBoxes} boxes/day</strong>
            </li>
            <li>
              <span>Error frequency (client estimate)</span>
              <strong className="tabular-nums">1 in every {baseline.errorCycleDays} working days</strong>
            </li>
            <li>
              <span>Boxes wasted or short per error day</span>
              <strong className="tabular-nums">{baseline.affectedBoxesPerErrorDay} boxes</strong>
            </li>
            <li>
              <span>Cost per wasted box</span>
              <strong className="tabular-nums">{formatINR(baseline.costPerWastedBox)}</strong>
            </li>
            <li>
              <span>Formula: Exposure per affected day</span>
              <strong className="tabular-nums">
                15 × ₹80 = {formatINR(baseline.affectedDayExposure)}
              </strong>
            </li>
          </ul>
        </article>

        {/* 2. Simulated SmartMeal Application Results */}
        <article className="card" style={{ borderTop: '4px solid var(--kitchen-a-fg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
            <Activity size={18} color="var(--kitchen-a-fg)" aria-hidden="true" />
            <h3 className="card-title" style={{ margin: 0 }}>
              2. Simulated SmartMeal Application Results
            </h3>
          </div>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Live metrics calculated directly from active records on{' '}
            <strong>{formatDateKeyLabel(simulated.targetDate)}</strong>:
          </p>

          <ul className="arithmetic-list">
            <li>
              <span>Accepted lunch boxes tallied</span>
              <strong className="tabular-nums">
                {simulated.acceptedBoxes} boxes ({simulated.acceptedOrdersCount} orders)
              </strong>
            </li>
            <li>
              <span>Late orders blocked (≥ 10:00 AM IST)</span>
              <strong className="tabular-nums">
                {simulated.lateRejectedCount} orders ({simulated.blockedLateBoxes} boxes)
              </strong>
            </li>
            <li>
              <span>Over-capacity orders blocked (&gt; 250)</span>
              <strong className="tabular-nums">
                {simulated.capacityRejectedCount} orders ({simulated.blockedCapacityBoxes} boxes)
              </strong>
            </li>
            <li>
              <span>Cancelled orders cleanly excluded</span>
              <strong className="tabular-nums">
                {simulated.cancelledOrdersCount} orders ({simulated.cancelledBoxes} boxes)
              </strong>
            </li>
            <li>
              <span>Manual arithmetic discrepancies</span>
              <strong className="tabular-nums" style={{ color: 'var(--veg-fg)' }}>
                0 (automated tally)
              </strong>
            </li>
          </ul>
        </article>

        {/* 3. Potential Financial Benefit */}
        <article className="card" style={{ borderTop: '4px solid var(--veg-fg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
            <ShieldCheck size={18} color="var(--veg-fg)" aria-hidden="true" />
            <h3 className="card-title" style={{ margin: 0 }}>
              3. Potential Financial Benefit (Illustrative)
            </h3>
          </div>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Maximum box-waste exposure addressed <em>if</em> digital cutoffs and automated tallies
            prevent the 1-in-20-day error pattern:
          </p>

          <ul className="arithmetic-list">
            <li>
              <span>Formula: Affected days per 30-day month</span>
              <strong className="tabular-nums">
                30 ÷ 20 = {baseline.expectedAffectedDaysPerMonth} days/mo
              </strong>
            </li>
            <li>
              <span>Formula: Monthly waste exposure ceiling</span>
              <strong className="tabular-nums" style={{ color: 'var(--veg-fg)' }}>
                ₹1,200 × 1.5 = {formatINR(potentialSavings.maxMonthlyExposureAddressed)}/mo
              </strong>
            </li>
            <li>
              <span>Formula: Annual waste exposure ceiling</span>
              <strong className="tabular-nums" style={{ color: 'var(--veg-fg)' }}>
                ₹1,800 × 12 = {formatINR(potentialSavings.maxAnnualExposureAddressed)}/yr
              </strong>
            </li>
            <li>
              <span>Simulated blocked box value (today)</span>
              <strong className="tabular-nums">
                {formatINR(potentialSavings.simulatedBlockedExposureToday)}
              </strong>
            </li>
          </ul>
        </article>

        {/* 4. Assumptions Used in Calculations */}
        <article className="card" style={{ borderTop: '4px solid var(--text-secondary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
            <FileSpreadsheet size={18} color="var(--text-secondary)" aria-hidden="true" />
            <h3 className="card-title" style={{ margin: 0 }}>
              4. Assumptions &amp; Scope Boundaries
            </h3>
          </div>

          <ul className="arithmetic-list">
            <li>
              <span>Monetary exposure vs. time saved</span>
              <strong style={{ textAlign: 'right' }}>Kept strictly separate (no ₹ mixing)</strong>
            </li>
            <li>
              <span>Operating calendar assumption</span>
              <strong className="tabular-nums">30 operating days/month, 12 months/yr</strong>
            </li>
            <li>
              <span>Illustrative daily time-saving note</span>
              <strong style={{ textAlign: 'right' }}>
                If 30 min/day saved on 20 working days = 10 hrs/mo (not converted to ₹)
              </strong>
            </li>
            <li>
              <span>Historical baseline logs</span>
              <strong style={{ textAlign: 'right' }}>Unavailable; client estimates used</strong>
            </li>
            <li>
              <span>Real-world savings guarantee</span>
              <strong style={{ textAlign: 'right' }}>None; depends on staff &amp; office adoption</strong>
            </li>
          </ul>
        </article>
      </div>

      {/* Problem-to-Solution Workflow Summary */}
      <article className="card">
        <h3 className="card-title">How SmartMeal Addresses Manual Ordering Pain Points</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Manual Ordering Problem</th>
                <th aria-hidden="true" style={{ width: 32 }}></th>
                <th>SmartMeal Solution</th>
              </tr>
            </thead>
            <tbody>
              {WORKFLOW_SOLUTIONS.map((row) => (
                <tr key={row.problem}>
                  <td>{row.problem}</td>
                  <td>
                    <ArrowRight size={15} color="var(--brand-primary)" aria-hidden="true" />
                  </td>
                  <td>
                    <strong>{row.solution}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
