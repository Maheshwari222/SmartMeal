import React, { useMemo, useState } from 'react';
import { Search, Ban, AlertCircle, RotateCcw } from 'lucide-react';
import { KITCHENS, ORDER_STATUS } from '../domain/constants.js';
import { formatDateKeyLabel, formatISTTime } from '../utils/clock.js';
import { ConfirmDialog } from './ConfirmDialog.jsx';

export function OrderManagement({
  ordersForDate,
  selectedDate,
  onDateChange,
  onCancelOrder,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [foodFilter, setFoodFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [kitchenFilter, setKitchenFilter] = useState('All');
  const [pendingCancelOrder, setPendingCancelOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    foodFilter !== 'All' ||
    statusFilter !== 'All' ||
    kitchenFilter !== 'All';

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ordersForDate.filter((order) => {
      if (query) {
        const matchesSearch =
          order.officeName.toLowerCase().includes(query) ||
          order.contactPerson.toLowerCase().includes(query) ||
          order.id.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }
      if (foodFilter !== 'All' && order.foodType !== foodFilter) return false;
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (kitchenFilter !== 'All' && order.assignedKitchen !== kitchenFilter) {
        return false;
      }
      return true;
    });
  }, [ordersForDate, searchQuery, foodFilter, statusFilter, kitchenFilter]);

  function resetFilters() {
    setSearchQuery('');
    setFoodFilter('All');
    setStatusFilter('All');
    setKitchenFilter('All');
  }

  function openCancelDialog(order) {
    setPendingCancelOrder(order);
    setCancelReason('');
  }

  function confirmCancellation() {
    if (!pendingCancelOrder) return;
    onCancelOrder({
      orderId: pendingCancelOrder.id,
      reason: cancelReason || 'Cancelled by manager',
    });
    setPendingCancelOrder(null);
    setCancelReason('');
  }

  function renderStatusBadge(status) {
    if (status === ORDER_STATUS.ACCEPTED) {
      return <span className="badge badge-accepted">Accepted</span>;
    }
    if (status === ORDER_STATUS.REJECTED) {
      return <span className="badge badge-rejected">Rejected</span>;
    }
    return <span className="badge badge-cancelled">Cancelled</span>;
  }

  function renderKitchenBadge(kitchen) {
    if (!kitchen) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
    return (
      <span
        className={`badge ${
          kitchen === 'Kitchen A' ? 'badge-kitchen-a' : 'badge-kitchen-b'
        }`}
      >
        {kitchen}
      </span>
    );
  }

  return (
    <section aria-labelledby="orders-heading">
      <div className="page-header">
        <div>
          <h2 id="orders-heading" className="page-title">
            Order Management
          </h2>
          <p className="page-description">
            Search, filter, audit rejections, and cancel orders for{' '}
            <strong>{formatDateKeyLabel(selectedDate)}</strong>. Cancelled orders are excluded from
            all kitchen and capacity totals.
          </p>
        </div>

        <div className="form-field" style={{ minWidth: 165 }}>
          <label className="form-label" htmlFor="orders-date" style={{ fontSize: '0.75rem' }}>
            Order Date
          </label>
          <input
            id="orders-date"
            type="date"
            className="form-input tabular-nums"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div className="filters-bar">
          <div className="form-field">
            <label className="form-label" htmlFor="order-search" style={{ fontSize: '0.75rem' }}>
              Search Office / Contact / ID
            </label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                id="order-search"
                type="search"
                className="form-input"
                style={{ paddingLeft: '2rem' }}
                placeholder="Search office or contact..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="food-filter" style={{ fontSize: '0.75rem' }}>
              Food Category
            </label>
            <select
              id="food-filter"
              className="form-select"
              value={foodFilter}
              onChange={(e) => setFoodFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Veg">Veg</option>
              <option value="Non-Veg">Non-Veg</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="status-filter" style={{ fontSize: '0.75rem' }}>
              Order Status
            </label>
            <select
              id="status-filter"
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value={ORDER_STATUS.ACCEPTED}>Accepted</option>
              <option value={ORDER_STATUS.REJECTED}>Rejected</option>
              <option value={ORDER_STATUS.CANCELLED}>Cancelled</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="kitchen-filter" style={{ fontSize: '0.75rem' }}>
              Kitchen
            </label>
            <select
              id="kitchen-filter"
              className="form-select"
              value={kitchenFilter}
              onChange={(e) => setKitchenFilter(e.target.value)}
            >
              <option value="All">All Kitchens</option>
              {KITCHENS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            marginBottom: '0.85rem',
            fontSize: '0.82rem',
            color: 'var(--text-muted)',
          }}
        >
          <span className="tabular-nums" data-testid="orders-count-summary">
            Showing {filteredOrders.length} of {ordersForDate.length} order{' '}
            {ordersForDate.length === 1 ? 'line' : 'lines'}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={resetFilters}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="empty-state">
            <AlertCircle size={28} aria-hidden="true" />
            <p>
              {ordersForDate.length === 0
                ? `No orders recorded for ${formatDateKeyLabel(selectedDate)}.`
                : 'No orders match the selected search or filters.'}
            </p>
          </div>
        ) : (
          <>
            <div className="table-wrap desktop-table-only">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Office Name</th>
                    <th>Food Category</th>
                    <th>Quantity</th>
                    <th>Submission Time</th>
                    <th>Assigned Kitchen</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>{order.officeName}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {order.contactPerson} · <span className="tabular-nums">{order.id}</span>
                        </div>
                        {order.rejectionReason && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--nonveg-fg)', marginTop: 2 }}>
                            {order.rejectionReason}
                          </div>
                        )}
                        {order.cancellationReason && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            Cancelled: {order.cancellationReason}
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            order.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'
                          }`}
                        >
                          {order.foodType}
                        </span>
                      </td>
                      <td className="tabular-nums">
                        <strong>{order.quantity}</strong> boxes
                      </td>
                      <td className="tabular-nums">{formatISTTime(order.submittedAt)} IST</td>
                      <td>{renderKitchenBadge(order.assignedKitchen)}</td>
                      <td>{renderStatusBadge(order.status)}</td>
                      <td style={{ textAlign: 'right' }}>
                        {order.status === ORDER_STATUS.ACCEPTED ? (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => openCancelDialog(order)}
                          >
                            <Ban size={14} aria-hidden="true" />
                            Cancel
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-orders-list">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.9rem',
                    background: 'var(--bg-canvas)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div>
                      <strong>{order.officeName}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {order.contactPerson} · {formatISTTime(order.submittedAt)} IST
                      </div>
                    </div>
                    {renderStatusBadge(order.status)}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginTop: '0.6rem',
                    }}
                  >
                    <span
                      className={`badge ${
                        order.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'
                      }`}
                    >
                      {order.foodType}
                    </span>
                    <strong className="tabular-nums">{order.quantity} boxes</strong>
                    {renderKitchenBadge(order.assignedKitchen)}
                  </div>

                  {order.rejectionReason && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--nonveg-fg)', marginTop: '0.45rem' }}>
                      {order.rejectionReason}
                    </div>
                  )}

                  {order.status === ORDER_STATUS.ACCEPTED && (
                    <div style={{ marginTop: '0.65rem' }}>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => openCancelDialog(order)}
                      >
                        <Ban size={14} aria-hidden="true" />
                        Cancel Order
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingCancelOrder)}
        title="Confirm Order Cancellation"
        description={
          pendingCancelOrder ? (
            <>
              Cancel <strong>{pendingCancelOrder.quantity} {pendingCancelOrder.foodType}</strong>{' '}
              boxes for <strong>{pendingCancelOrder.officeName}</strong> (assigned to{' '}
              <strong>{pendingCancelOrder.assignedKitchen}</strong>)? Cancelled boxes will be
              immediately removed from kitchen totals and daily capacity.
            </>
          ) : null
        }
        confirmLabel="Confirm Cancel Order"
        cancelLabel="Keep Order"
        confirmVariant="danger"
        onConfirm={confirmCancellation}
        onClose={() => setPendingCancelOrder(null)}
      >
        <div className="form-field">
          <label className="form-label" htmlFor="cancel-reason-input">
            Reason (optional)
          </label>
          <input
            id="cancel-reason-input"
            type="text"
            className="form-input"
            placeholder="e.g. Office holiday / headcount changed"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </section>
  );
}
