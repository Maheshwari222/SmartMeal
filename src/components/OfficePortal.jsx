import React, { useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, Clock, Send, RotateCcw } from 'lucide-react';
import { DAILY_CAPACITY } from '../domain/constants.js';
import {
  formatDateKeyLabel,
  formatISTTime,
  getISTDateKey,
  isBeforeCutoff,
} from '../utils/clock.js';

function createIdempotencyKey() {
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function OfficePortal({ clock, summaryForDate, selectedDate, onDateChange, onSubmitOrder }) {
  const [officeName, setOfficeName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [foodType, setFoodType] = useState('Veg');
  const [quantity, setQuantity] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const submitLockRef = useRef(false);

  const now = clock.now();
  const todayIST = getISTDateKey(now);
  const isToday = selectedDate === todayIST;
  const cutoffOpen = !isToday || isBeforeCutoff(now);
  const hasFormText = Boolean(officeName || contactPerson || quantity);

  function resetIdempotencyKey() {
    idempotencyKeyRef.current = createIdempotencyKey();
  }

  function handleFieldChange(fieldName, setter) {
    return (value) => {
      setter(value);
      if (fieldErrors[fieldName]) {
        setFieldErrors((prev) => ({ ...prev, [fieldName]: undefined }));
      }
      resetIdempotencyKey();
    };
  }

  function handleClearForm() {
    setOfficeName('');
    setContactPerson('');
    setFoodType('Veg');
    setQuantity('');
    setFieldErrors({});
    resetIdempotencyKey();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (submitLockRef.current || isSubmitting) {
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    const result = onSubmitOrder({
      input: {
        officeName,
        contactPerson,
        foodType,
        quantity,
        orderDate: selectedDate,
      },
      idempotencyKey: idempotencyKeyRef.current,
    });

    if (result.ok) {
      setFieldErrors({});
      setFeedback({
        type: 'success',
        title: 'Order Accepted',
        message: result.message,
        order: result.order,
      });
      setOfficeName('');
      setContactPerson('');
      setQuantity('');
      resetIdempotencyKey();
    } else {
      setFieldErrors(result.fieldErrors || {});
      setFeedback({
        type: 'error',
        title:
          result.errorType === 'cutoff'
            ? 'Order Rejected — Past 10:00 AM IST Cutoff'
            : result.errorType === 'capacity'
              ? 'Order Rejected — Capacity Limit Reached'
              : 'Unable to Submit Order',
        message: result.message,
      });
      if (result.errorType !== 'duplicate') {
        resetIdempotencyKey();
      }
    }

    submitLockRef.current = false;
    setIsSubmitting(false);
  }

  return (
    <section aria-labelledby="portal-heading">
      <div className="page-header">
        <div>
          <h2 id="portal-heading" className="page-title">
            Office Lunch Order Portal
          </h2>
          <p className="page-description">
            Submit daily office lunch box orders before 10:00 AM IST. Orders are automatically
            tallied and routed to Kitchen A or Kitchen B.
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 className="card-title" style={{ margin: 0 }}>New Office Order</h3>
            {hasFormText && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearForm}
              >
                <RotateCcw size={13} aria-hidden="true" />
                Clear
              </button>
            )}
          </div>

          {feedback && (
            <div
              className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
              role="status"
              aria-live="polite"
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              ) : (
                <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              )}
              <div style={{ width: '100%' }}>
                <strong>{feedback.title}</strong>
                <div>{feedback.message}</div>
                {feedback.order && (
                  <div className="receipt-grid">
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Order ID:</span>{' '}
                      <strong className="tabular-nums">{feedback.order.id}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Kitchen:</span>{' '}
                      <strong>{feedback.order.assignedKitchen}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Order:</span>{' '}
                      <strong>
                        {feedback.order.quantity} {feedback.order.foodType}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Submitted:</span>{' '}
                      <strong className="tabular-nums">
                        {formatISTTime(feedback.order.submittedAt)} IST
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-field full-width">
                <label className="form-label" htmlFor="office-name">
                  Office Name *
                </label>
                <input
                  id="office-name"
                  type="text"
                  maxLength={100}
                  className={`form-input ${fieldErrors.officeName ? 'input-error' : ''}`}
                  placeholder="e.g. Hebbal Software Office"
                  value={officeName}
                  onChange={(e) => handleFieldChange('officeName', setOfficeName)(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.officeName)}
                  aria-describedby={fieldErrors.officeName ? 'office-name-error' : undefined}
                  required
                />
                {fieldErrors.officeName && (
                  <span id="office-name-error" className="field-error-text">
                    {fieldErrors.officeName}
                  </span>
                )}
              </div>

              <div className="form-field full-width">
                <label className="form-label" htmlFor="contact-person">
                  Contact Person *
                </label>
                <input
                  id="contact-person"
                  type="text"
                  maxLength={100}
                  className={`form-input ${fieldErrors.contactPerson ? 'input-error' : ''}`}
                  placeholder="e.g. Arjun Deshmukh"
                  value={contactPerson}
                  onChange={(e) =>
                    handleFieldChange('contactPerson', setContactPerson)(e.target.value)
                  }
                  aria-invalid={Boolean(fieldErrors.contactPerson)}
                  aria-describedby={
                    fieldErrors.contactPerson ? 'contact-person-error' : undefined
                  }
                  required
                />
                {fieldErrors.contactPerson && (
                  <span id="contact-person-error" className="field-error-text">
                    {fieldErrors.contactPerson}
                  </span>
                )}
              </div>

              <div className="form-field full-width">
                <span className="form-label" id="food-type-label">
                  Food Type *
                </span>
                <div className="radio-cards" role="radiogroup" aria-labelledby="food-type-label">
                  <label
                    className={`radio-card ${foodType === 'Veg' ? 'selected-veg' : ''}`}
                  >
                    <input
                      type="radio"
                      name="foodType"
                      value="Veg"
                      checked={foodType === 'Veg'}
                      onChange={() => handleFieldChange('foodType', setFoodType)('Veg')}
                    />
                    Veg Lunch Box
                  </label>
                  <label
                    className={`radio-card ${foodType === 'Non-Veg' ? 'selected-nonveg' : ''}`}
                  >
                    <input
                      type="radio"
                      name="foodType"
                      value="Non-Veg"
                      checked={foodType === 'Non-Veg'}
                      onChange={() => handleFieldChange('foodType', setFoodType)('Non-Veg')}
                    />
                    Non-Veg Lunch Box
                  </label>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="order-quantity">
                  Quantity (Boxes) *
                </label>
                <input
                  id="order-quantity"
                  type="number"
                  min="1"
                  step="1"
                  className={`form-input tabular-nums ${fieldErrors.quantity ? 'input-error' : ''}`}
                  placeholder="e.g. 25"
                  value={quantity}
                  onChange={(e) => handleFieldChange('quantity', setQuantity)(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.quantity)}
                  aria-describedby={fieldErrors.quantity ? 'quantity-error' : undefined}
                  required
                />
                {fieldErrors.quantity && (
                  <span id="quantity-error" className="field-error-text">
                    {fieldErrors.quantity}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="order-date">
                  Order Date *
                </label>
                <input
                  id="order-date"
                  type="date"
                  className={`form-input tabular-nums ${fieldErrors.orderDate ? 'input-error' : ''}`}
                  value={selectedDate}
                  onChange={(e) => {
                    onDateChange(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, orderDate: undefined }));
                    resetIdempotencyKey();
                  }}
                  aria-invalid={Boolean(fieldErrors.orderDate)}
                  aria-describedby={fieldErrors.orderDate ? 'order-date-error' : undefined}
                  required
                />
                {fieldErrors.orderDate && (
                  <span id="order-date-error" className="field-error-text">
                    {fieldErrors.orderDate}
                  </span>
                )}
              </div>

              <div className="form-field full-width" style={{ marginTop: '0.25rem' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  <Send size={16} aria-hidden="true" />
                  {isSubmitting ? 'Submitting Order...' : 'Submit Lunch Order'}
                </button>
              </div>
            </div>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card">
            <h3 className="card-title">Ordering Window &amp; Daily Capacity</h3>

            <div className={`alert ${cutoffOpen ? 'alert-success' : 'alert-warning'}`} style={{ marginBottom: '0.9rem' }}>
              <Clock size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>
                  {cutoffOpen
                    ? 'Ordering Window Open'
                    : 'Same-Day Cutoff Passed (10:00 AM IST)'}
                </strong>
                <div>
                  Current IST time: <strong className="tabular-nums">{formatISTTime(now)}</strong>.{' '}
                  {isToday
                    ? cutoffOpen
                      ? 'Orders submitted strictly before 10:00 AM IST are accepted.'
                      : 'Submissions at or after 10:00 AM IST for today are automatically rejected.'
                    : `Scheduling advance order for ${formatDateKeyLabel(selectedDate)}.`}
                </div>
              </div>
            </div>

            <div className="kpi-card" style={{ boxShadow: 'none' }}>
              <div className="kpi-label">
                <span>Remaining Daily Capacity ({formatDateKeyLabel(selectedDate)})</span>
                <span className="tabular-nums">
                  {summaryForDate.totalAcceptedBoxes} / {DAILY_CAPACITY} used
                </span>
              </div>
              <div className="kpi-value tabular-nums">
                {summaryForDate.remainingCapacity} boxes left
              </div>
              <div className="progress-track" aria-hidden="true">
                <div
                  className={`progress-fill ${summaryForDate.isCapacityFull ? 'full' : ''}`}
                  style={{ width: `${summaryForDate.capacityUtilizationPct}%` }}
                />
              </div>
              <p className="kpi-sub">
                Orders exceeding remaining capacity are automatically rejected to prevent kitchen overload.
              </p>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">Automated Order Rules</h3>
            <ul
              style={{
                margin: 0,
                paddingLeft: '1.1rem',
                fontSize: '0.86rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
              }}
            >
              <li>
                <strong>Cutoff Rule:</strong> Same-day orders must be submitted strictly before{' '}
                <strong>10:00 AM IST</strong>.
              </li>
              <li>
                <strong>Capacity Guard:</strong> Total accepted volume is capped at{' '}
                <strong>250 boxes/day</strong> across both kitchens.
              </li>
              <li>
                <strong>Kitchen Routing:</strong> Each accepted order is kept whole and routed
                deterministically to <strong>Kitchen A</strong> or <strong>Kitchen B</strong>.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
