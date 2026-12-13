import React from 'react';
import {
  PackageCheck,
  Leaf,
  Drumstick,
  CheckCircle,
  XCircle,
  Gauge,
  AlertTriangle,
} from 'lucide-react';
import { ALLOCATION_STRATEGIES, KITCHENS } from '../domain/constants.js';
import { formatDateKeyLabel } from '../utils/clock.js';

export function Dashboard({
  summary,
  selectedDate,
  onDateChange,
  allocationStrategy,
  onChangeStrategy,
  onNavigateTab,
}) {
  const nearCapacity =
    summary.capacityUtilizationPct >= 85 && !summary.isCapacityFull;

  const vegSharePct =
    summary.totalAcceptedBoxes > 0
      ? Math.round((summary.totalVegBoxes / summary.totalAcceptedBoxes) * 100)
      : 0;
  const nonVegSharePct =
    summary.totalAcceptedBoxes > 0 ? 100 - vegSharePct : 0;

  const kitchenABoxes = summary.kitchens['Kitchen A'].totalBoxes;
  const kitchenBBoxes = summary.kitchens['Kitchen B'].totalBoxes;
  const kitchenASharePct =
    summary.totalAcceptedBoxes > 0
      ? Math.round((kitchenABoxes / summary.totalAcceptedBoxes) * 100)
      : 0;
  const kitchenBSharePct =
    summary.totalAcceptedBoxes > 0 ? 100 - kitchenASharePct : 0;

  return (
    <section aria-labelledby="dashboard-heading">
      <div className="page-header">
        <div>
          <h2 id="dashboard-heading" className="page-title">
            Kitchen Management Dashboard
          </h2>
          <p className="page-description">
            Real-time box counts, veg/non-veg splits, capacity tracking, and kitchen allocations for{' '}
            <strong>{formatDateKeyLabel(selectedDate)}</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <div className="form-field" style={{ minWidth: 160 }}>
            <label className="form-label" htmlFor="dashboard-date" style={{ fontSize: '0.75rem' }}>
              Order Date
            </label>
            <input
              id="dashboard-date"
              type="date"
              className="form-input tabular-nums"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
            />
          </div>

          <div className="form-field" style={{ minWidth: 210 }}>
            <label
              className="form-label"
              htmlFor="allocation-strategy"
              style={{ fontSize: '0.75rem' }}
            >
              Allocation Rule (New Orders)
            </label>
            <select
              id="allocation-strategy"
              className="form-select"
              value={allocationStrategy}
              onChange={(e) => onChangeStrategy(e.target.value)}
            >
              <option value={ALLOCATION_STRATEGIES.ROUND_ROBIN}>
                Round-Robin (Default)
              </option>
              <option value={ALLOCATION_STRATEGIES.LEAST_LOADED}>
                Least-Loaded Kitchen
              </option>
            </select>
          </div>
        </div>
      </div>

      {summary.isCapacityFull && (
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Daily Capacity Reached ({summary.dailyCapacity} / {summary.dailyCapacity} boxes)</strong>
            <div>
              No remaining capacity for {formatDateKeyLabel(selectedDate)}. Any new order will be rejected unless an existing order is cancelled.
            </div>
          </div>
        </div>
      )}

      {nearCapacity && (
        <div className="alert alert-warning" role="status">
          <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Approaching Daily Capacity ({summary.capacityUtilizationPct}% used)</strong>
            <div>
              Only {summary.remainingCapacity} boxes remaining before reaching the {summary.dailyCapacity}-box limit.
            </div>
          </div>
        </div>
      )}

      {summary.totalOrdersCount === 0 && (
        <div className="alert alert-info" role="status">
          <div>
            <strong>No orders recorded for {formatDateKeyLabel(selectedDate)} yet.</strong>{' '}
            Submit a new order in the <strong>Office Portal</strong> or switch back to{' '}
            <strong>Sample Data Mode</strong> from the header to explore preloaded data.
          </div>
        </div>
      )}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Accepted Boxes</span>
            <PackageCheck size={16} aria-hidden="true" />
          </div>
          <div className="kpi-value tabular-nums" data-testid="kpi-total-boxes">
            {summary.totalAcceptedBoxes}
          </div>
          <div className="kpi-sub">Out of {summary.dailyCapacity} daily capacity</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Veg Boxes</span>
            <Leaf size={16} color="var(--veg-fg)" aria-hidden="true" />
          </div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--veg-fg)' }} data-testid="kpi-veg-boxes">
            {summary.totalVegBoxes}
          </div>
          <div className="kpi-sub">{vegSharePct}% of active volume</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Total Non-Veg Boxes</span>
            <Drumstick size={16} color="var(--nonveg-fg)" aria-hidden="true" />
          </div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--nonveg-fg)' }} data-testid="kpi-nonveg-boxes">
            {summary.totalNonVegBoxes}
          </div>
          <div className="kpi-sub">{nonVegSharePct}% of active volume</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Accepted Orders</span>
            <CheckCircle size={16} color="var(--veg-fg)" aria-hidden="true" />
          </div>
          <div className="kpi-value tabular-nums" data-testid="kpi-accepted-orders">
            {summary.acceptedOrdersCount}
          </div>
          <div className="kpi-sub">{summary.cancelledOrdersCount} cancelled (excluded)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Rejected Orders</span>
            <XCircle size={16} color="var(--nonveg-fg)" aria-hidden="true" />
          </div>
          <div className="kpi-value tabular-nums" data-testid="kpi-rejected-orders">
            {summary.rejectedOrdersCount}
          </div>
          <div className="kpi-sub">Cutoff or capacity rejections</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Remaining Capacity</span>
            <Gauge size={16} aria-hidden="true" />
          </div>
          <div className="kpi-value tabular-nums" data-testid="kpi-remaining-capacity">
            {summary.remainingCapacity}
          </div>
          <div className="progress-track" aria-hidden="true">
            <div
              className={`progress-fill ${summary.isCapacityFull ? 'full' : ''}`}
              style={{ width: `${summary.capacityUtilizationPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="two-col-grid" style={{ marginBottom: '1rem' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="card-title" style={{ margin: 0 }}>Dietary Mix (Veg vs Non-Veg)</h3>
            <span className="tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {summary.totalAcceptedBoxes} total boxes
            </span>
          </div>
          <div className="split-bar-track" aria-hidden="true">
            <div className="split-bar-veg" style={{ width: `${vegSharePct}%` }} />
            <div className="split-bar-nonveg" style={{ width: `${nonVegSharePct}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--veg-fg)', fontWeight: 600 }} className="tabular-nums">
              Veg: {summary.totalVegBoxes} ({vegSharePct}%)
            </span>
            <span style={{ color: 'var(--nonveg-fg)', fontWeight: 600 }} className="tabular-nums">
              Non-Veg: {summary.totalNonVegBoxes} ({nonVegSharePct}%)
            </span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="card-title" style={{ margin: 0 }}>Kitchen Load Balance</h3>
            <span className="tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              A vs B split
            </span>
          </div>
          <div className="split-bar-track" aria-hidden="true">
            <div className="split-bar-kitchen-a" style={{ width: `${kitchenASharePct}%` }} />
            <div className="split-bar-kitchen-b" style={{ width: `${kitchenBSharePct}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--kitchen-a-fg)', fontWeight: 600 }} className="tabular-nums">
              Kitchen A: {kitchenABoxes} ({kitchenASharePct}%)
            </span>
            <span style={{ color: 'var(--kitchen-b-fg)', fontWeight: 600 }} className="tabular-nums">
              Kitchen B: {kitchenBBoxes} ({kitchenBSharePct}%)
            </span>
          </div>
        </div>
      </div>

      <div className="two-col-grid">
        {KITCHENS.map((kitchenName) => {
          const kitchen = summary.kitchens[kitchenName];
          const isA = kitchenName === 'Kitchen A';
          const sharePct =
            summary.totalAcceptedBoxes > 0
              ? Math.round((kitchen.totalBoxes / summary.totalAcceptedBoxes) * 100)
              : 0;

          return (
            <div
              key={kitchenName}
              className={`kitchen-prep-card ${isA ? 'kitchen-a' : 'kitchen-b'}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 className="card-title" style={{ margin: 0 }}>
                  {kitchenName}
                </h3>
                <span className={`badge ${isA ? 'badge-kitchen-a' : 'badge-kitchen-b'}`}>
                  {kitchen.orderCount} {kitchen.orderCount === 1 ? 'order' : 'orders'} · {sharePct}% share
                </span>
              </div>

              <div className="prep-stat-row">
                <div className="prep-stat-box">
                  <div className="prep-stat-num tabular-nums" data-testid={`${kitchenName}-total`}>
                    {kitchen.totalBoxes}
                  </div>
                  <div className="prep-stat-label">Total Boxes</div>
                </div>
                <div className="prep-stat-box veg">
                  <div className="prep-stat-num tabular-nums">{kitchen.vegBoxes}</div>
                  <div className="prep-stat-label">Veg Boxes</div>
                </div>
                <div className="prep-stat-box nonveg">
                  <div className="prep-stat-num tabular-nums">{kitchen.nonVegBoxes}</div>
                  <div className="prep-stat-label">Non-Veg</div>
                </div>
              </div>

              {kitchen.orders.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  No accepted orders assigned to {kitchenName} for this date.
                </p>
              ) : (
                <ul className="prep-order-list">
                  {kitchen.orders.map((order) => (
                    <li key={order.id} className="prep-order-item">
                      <div>
                        <strong>{order.officeName}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {order.contactPerson}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span
                          className={`badge ${
                            order.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'
                          }`}
                        >
                          {order.foodType}
                        </span>
                        <strong className="tabular-nums">{order.quantity}</strong>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <div
        className="card"
        style={{
          marginTop: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div>
          <strong>
            {summary.rejectedOrdersCount > 0
              ? `${summary.rejectedOrdersCount} rejected order(s) logged for this date`
              : 'Need mobile prep sheets or waste-reduction math?'}
          </strong>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Inspect audit logs in Orders, open the Kitchen View prep sheet, or review client impact.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigateTab('orders')}
          >
            Review Orders Log
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigateTab('kitchen')}
          >
            Open Kitchen View
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigateTab('impact')}
          >
            View Business Impact
          </button>
        </div>
      </div>
    </section>
  );
}
