import React from 'react';
import { ChefHat, Clock, Printer } from 'lucide-react';
import { KITCHENS } from '../domain/constants.js';
import { formatDateKeyLabel, formatISTTime } from '../utils/clock.js';

export function KitchenDisplay({ summary, selectedDate, onDateChange }) {
  return (
    <section aria-labelledby="kitchen-view-heading">
      <div className="page-header">
        <div>
          <h2 id="kitchen-view-heading" className="page-title">
            Kitchen Preparation Display
          </h2>
          <p className="page-description">
            Mobile-friendly prep sheets for Kitchen A &amp; Kitchen B on{' '}
            <strong>{formatDateKeyLabel(selectedDate)}</strong>. Only confirmed active orders are shown.
          </p>
        </div>

        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'flex-end' }}>
          <div className="form-field" style={{ minWidth: 165 }}>
            <label className="form-label" htmlFor="kitchen-date" style={{ fontSize: '0.75rem' }}>
              Prep Date
            </label>
            <input
              id="kitchen-date"
              type="date"
              className="form-input tabular-nums"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => window.print()}
          >
            <Printer size={16} aria-hidden="true" />
            Print Prep Sheet
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ChefHat size={20} color="var(--brand-primary)" aria-hidden="true" />
            <strong>Combined Daily Prep Summary</strong>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <span className="badge badge-veg tabular-nums">
              Veg: {summary.totalVegBoxes} boxes
            </span>
            <span className="badge badge-nonveg tabular-nums">
              Non-Veg: {summary.totalNonVegBoxes} boxes
            </span>
            <span
              className="badge tabular-nums"
              style={{
                background: 'var(--text-primary)',
                color: '#ffffff',
              }}
            >
              Total to Prepare: {summary.totalAcceptedBoxes} boxes
            </span>
          </div>
        </div>
      </div>

      <div className="two-col-grid">
        {KITCHENS.map((kitchenName) => {
          const kitchen = summary.kitchens[kitchenName];
          const isA = kitchenName === 'Kitchen A';

          return (
            <article
              key={kitchenName}
              className={`kitchen-prep-card ${isA ? 'kitchen-a' : 'kitchen-b'}`}
              aria-label={`${kitchenName} preparation card`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 className="card-title" style={{ margin: 0, fontSize: '1.2rem' }}>
                  {kitchenName}
                </h3>
                <span className={`badge ${isA ? 'badge-kitchen-a' : 'badge-kitchen-b'}`}>
                  {kitchen.orderCount} assigned {kitchen.orderCount === 1 ? 'order' : 'orders'}
                </span>
              </div>

              <div className="prep-stat-row">
                <div className="prep-stat-box">
                  <div className="prep-stat-num tabular-nums">{kitchen.totalBoxes}</div>
                  <div className="prep-stat-label">Total to Prepare</div>
                </div>
                <div className="prep-stat-box veg">
                  <div className="prep-stat-num tabular-nums">{kitchen.vegBoxes}</div>
                  <div className="prep-stat-label">Veg Prep</div>
                </div>
                <div className="prep-stat-box nonveg">
                  <div className="prep-stat-num tabular-nums">{kitchen.nonVegBoxes}</div>
                  <div className="prep-stat-label">Non-Veg Prep</div>
                </div>
              </div>

              <h4
                style={{
                  margin: '0 0 0.55rem',
                  fontSize: '0.82rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: 'var(--text-muted)',
                }}
              >
                Assigned Office Orders
              </h4>

              {kitchen.orders.length === 0 ? (
                <div className="empty-state" style={{ padding: '1.25rem 0.5rem' }}>
                  <p>No active orders assigned to {kitchenName} yet.</p>
                </div>
              ) : (
                <ol className="prep-order-list">
                  {kitchen.orders.map((order, index) => (
                    <li key={order.id} className="prep-order-item">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                          {index + 1}. {order.officeName}
                        </div>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: 'var(--text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            marginTop: '0.15rem',
                          }}
                        >
                          <Clock size={12} aria-hidden="true" />
                          {formatISTTime(order.submittedAt)} IST · {order.contactPerson}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div
                          className="tabular-nums"
                          style={{ fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.1 }}
                        >
                          {order.quantity}
                        </div>
                        <span
                          className={`badge ${
                            order.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'
                          }`}
                          style={{ marginTop: '0.2rem' }}
                        >
                          {order.foodType}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
