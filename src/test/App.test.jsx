import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';
import { buildISTTimestamp, createFixedClock } from '../utils/clock.js';

describe('SmartMeal UI End-to-End Workflows', () => {
  it('allows switching to Live Mode, submitting an order before 10:00 AM, and viewing updated Dashboard & Kitchen View', async () => {
    const user = userEvent.setup();
    const fixedClock = createFixedClock(buildISTTimestamp('2026-12-10', 9, 30));

    render(<App initialClock={fixedClock} />);

    // Verify sample mode badge is visible by default
    expect(screen.getByTestId('mode-indicator')).toHaveTextContent('Sample Data Mode');

    // Switch to Live Storage Mode for clean empty state
    await user.click(screen.getByRole('button', { name: /Switch to Live Mode/i }));
    expect(screen.getByTestId('mode-indicator')).toHaveTextContent('Live Storage Mode');

    // Submit a valid Veg order at 09:30 AM IST
    await user.type(screen.getByLabelText(/Office Name/i), 'Mysuru Silk Corp');
    await user.type(screen.getByLabelText(/Contact Person/i), 'Nandini');
    await user.type(screen.getByLabelText(/Quantity/i), '45');
    await user.click(screen.getByRole('button', { name: /Submit Lunch Order/i }));

    expect(await screen.findByText(/Order Accepted/i)).toBeInTheDocument();

    // Navigate to Dashboard and verify totals
    await user.click(screen.getByRole('button', { name: /^Dashboard$/i }));
    expect(screen.getByTestId('kpi-total-boxes')).toHaveTextContent('45');
    expect(screen.getByTestId('kpi-veg-boxes')).toHaveTextContent('45');
    expect(screen.getByTestId('kpi-remaining-capacity')).toHaveTextContent('205');
    expect(screen.getByTestId('Kitchen A-total')).toHaveTextContent('45');

    // Navigate to Kitchen View and verify prep display
    await user.click(screen.getByRole('button', { name: /^Kitchen View$/i }));
    expect(screen.getByText(/Mysuru Silk Corp/i)).toBeInTheDocument();
  });

  it('persists submitted orders in localStorage across re-mounts and checks 09:59 vs 10:01 AM cutoff', async () => {
    const user = userEvent.setup();
    const fixedClock = createFixedClock(buildISTTimestamp('2026-12-10', 9, 59));

    const { unmount } = render(<App initialClock={fixedClock} />);

    // Switch to Live Storage Mode and submit at 09:59 AM IST (accepted)
    await user.click(screen.getByRole('button', { name: /Switch to Live Mode/i }));
    await user.type(screen.getByLabelText(/Office Name/i), 'Morning Office');
    await user.type(screen.getByLabelText(/Contact Person/i), 'Asha');
    await user.type(screen.getByLabelText(/Quantity/i), '25');
    await user.click(screen.getByRole('button', { name: /Submit Lunch Order/i }));
    expect(await screen.findByText(/Order Accepted/i)).toBeInTheDocument();

    // Switch demo clock to 10:01 AM IST (rejected)
    await user.selectOptions(screen.getByLabelText(/Demo Clock Simulation/i), '10:01');
    await user.type(screen.getByLabelText(/Office Name/i), 'Late Afternoon Office');
    await user.type(screen.getByLabelText(/Contact Person/i), 'Bala');
    await user.type(screen.getByLabelText(/Quantity/i), '10');
    await user.click(screen.getByRole('button', { name: /Submit Lunch Order/i }));
    expect(
      await screen.findByText(/Order Rejected — Past 10:00 AM IST Cutoff/i)
    ).toBeInTheDocument();

    // Unmount and remount to verify localStorage persistence
    unmount();
    render(<App initialClock={fixedClock} />);
    expect(screen.getByTestId('mode-indicator')).toHaveTextContent('Live Storage Mode');

    await user.click(screen.getByRole('button', { name: /^Dashboard$/i }));
    expect(screen.getByTestId('kpi-total-boxes')).toHaveTextContent('25');
    expect(screen.getByTestId('kpi-accepted-orders')).toHaveTextContent('1');
    expect(screen.getByTestId('kpi-rejected-orders')).toHaveTextContent('1');
  });

  it('enforces the 10:00 AM IST cutoff via the Demo Clock selector and supports order cancellation', async () => {
    const user = userEvent.setup();
    const fixedClock = createFixedClock(buildISTTimestamp('2026-12-10', 9, 30));

    render(<App initialClock={fixedClock} />);

    // Switch demo clock to exact 10:00 AM IST cutoff
    await user.selectOptions(screen.getByLabelText(/Demo Clock Simulation/i), '10:00');

    await user.type(screen.getByLabelText(/Office Name/i), 'Late Office');
    await user.type(screen.getByLabelText(/Contact Person/i), 'Vikram');
    await user.type(screen.getByLabelText(/Quantity/i), '15');
    await user.click(screen.getByRole('button', { name: /Submit Lunch Order/i }));

    expect(
      await screen.findByText(/Order Rejected — Past 10:00 AM IST Cutoff/i)
    ).toBeInTheDocument();

    // Navigate to Orders and cancel Hospital Admin (30 Veg) with confirmation
    await user.click(screen.getByRole('button', { name: /^Orders$/i }));
    const table = screen.getByRole('table');
    const hospitalRow = within(table).getByText('Hospital Admin').closest('tr');
    await user.click(within(hospitalRow).getByRole('button', { name: /Cancel/i }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Cancel Order/i }));

    // Dashboard should now show 75 accepted boxes (105 - 30)
    await user.click(screen.getByRole('button', { name: /^Dashboard$/i }));
    expect(screen.getByTestId('kpi-total-boxes')).toHaveTextContent('75');
    expect(screen.getByTestId('kpi-veg-boxes')).toHaveTextContent('55');
  });

  it('supports search and filters in Order Management and safely confirms Sample Data reset', async () => {
    const user = userEvent.setup();
    const fixedClock = createFixedClock(buildISTTimestamp('2026-12-10', 9, 30));

    render(<App initialClock={fixedClock} />);

    // Validate inline form errors on empty submission
    await user.click(screen.getByRole('button', { name: /Submit Lunch Order/i }));
    expect(await screen.findByText(/Unable to Submit Order/i)).toBeInTheDocument();
    const officeInput = screen.getByLabelText(/Office Name/i);
    expect(officeInput).toHaveAttribute('aria-invalid', 'true');
    expect(officeInput).toHaveAccessibleDescription('Office name is required.');

    // Submit an extra order in Sample Mode
    await user.type(screen.getByLabelText(/Office Name/i), 'Extra Demo Office');
    await user.type(screen.getByLabelText(/Contact Person/i), 'Rohan');
    await user.type(screen.getByLabelText(/Quantity/i), '10');
    await user.click(screen.getByRole('button', { name: /Submit Lunch Order/i }));
    expect(await screen.findByText(/Order Accepted/i)).toBeInTheDocument();

    // Navigate to Orders and verify search & filters
    await user.click(screen.getByRole('button', { name: /^Orders$/i }));
    expect(screen.getByTestId('orders-count-summary')).toHaveTextContent('Showing 6 of 6');

    await user.selectOptions(screen.getByLabelText(/Food Category/i), 'Non-Veg');
    expect(screen.getByTestId('orders-count-summary')).toHaveTextContent('Showing 2 of 6');

    await user.type(screen.getByLabelText(/Search Office/i), 'Law College');
    expect(screen.getByTestId('orders-count-summary')).toHaveTextContent('Showing 1 of 6');

    await user.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByTestId('orders-count-summary')).toHaveTextContent('Showing 6 of 6');

    // Click Reset Sample Data, cancel first to ensure safety, then confirm reset
    await user.click(screen.getByRole('button', { name: /Reset Sample Data/i }));
    const cancelDialog = screen.getByRole('dialog');
    await user.click(within(cancelDialog).getByRole('button', { name: /Keep Current Sample Data/i }));
    expect(screen.getByTestId('orders-count-summary')).toHaveTextContent('Showing 6 of 6');

    await user.click(screen.getByRole('button', { name: /Reset Sample Data/i }));
    const confirmDialog = screen.getByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: /Confirm Reset Sample Data/i }));
    expect(screen.getByTestId('orders-count-summary')).toHaveTextContent('Showing 5 of 5');
  });
});
