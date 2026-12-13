import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  ALLOCATION_STRATEGIES,
  APP_MODES,
  DAILY_CAPACITY,
} from './domain/constants.js';
import {
  calculateDashboardSummary,
  cancelOrder,
  submitOrder,
} from './domain/orderService.js';
import { calculateClientValueMetrics } from './domain/valueCalculator.js';
import { createSampleOrders } from './data/sampleData.js';
import {
  buildISTTimestamp,
  createFixedClock,
  createSystemClock,
  getISTDateKey,
} from './utils/clock.js';
import {
  loadAllocationStrategy,
  loadAppMode,
  loadOrdersForMode,
  saveAllocationStrategy,
  saveAppMode,
  saveOrdersForMode,
} from './utils/storage.js';
import { Navbar } from './components/Navbar.jsx';
import { OfficePortal } from './components/OfficePortal.jsx';
import { Dashboard } from './components/Dashboard.jsx';
import { OrderManagement } from './components/OrderManagement.jsx';
import { KitchenDisplay } from './components/KitchenDisplay.jsx';
import { BusinessImpact } from './components/BusinessImpact.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';

export function App({ initialClock = null }) {
  const baseSystemClock = useMemo(
    () => initialClock || createSystemClock(),
    [initialClock]
  );

  const todayIST = useMemo(
    () => getISTDateKey(baseSystemClock.now()),
    [baseSystemClock]
  );

  const [activeTab, setActiveTab] = useState('portal');
  const [appMode, setAppMode] = useState(() => loadAppMode());
  const [allocationStrategy, setAllocationStrategy] = useState(() =>
    loadAllocationStrategy()
  );
  const [selectedDate, setSelectedDate] = useState(todayIST);
  const [clockPreset, setClockPreset] = useState('live');
  const [tick, setTick] = useState(0);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [systemNotice, setSystemNotice] = useState(null);

  // Refresh live clock display every 30 seconds when in Real System IST mode
  useEffect(() => {
    if (clockPreset !== 'live') return undefined;
    const timer = window.setInterval(() => setTick((t) => t + 1), 30000);
    return () => window.clearInterval(timer);
  }, [clockPreset]);

  const activeClock = useMemo(() => {
    if (clockPreset === 'live') {
      return baseSystemClock;
    }
    const [hh, mm] = clockPreset.split(':').map(Number);
    return createFixedClock(buildISTTimestamp(todayIST, hh, mm));
  }, [clockPreset, baseSystemClock, todayIST, tick]);

  const [sampleOrders, setSampleOrders] = useState(() => {
    const stored = loadOrdersForMode(APP_MODES.SAMPLE);
    if (stored && stored.length > 0) return stored;
    const seeded = createSampleOrders(todayIST, ALLOCATION_STRATEGIES.ROUND_ROBIN);
    saveOrdersForMode(APP_MODES.SAMPLE, seeded);
    return seeded;
  });

  const [liveOrders, setLiveOrders] = useState(() => {
    const stored = loadOrdersForMode(APP_MODES.LIVE);
    return stored || [];
  });

  const activeOrders = appMode === APP_MODES.SAMPLE ? sampleOrders : liveOrders;

  function updateActiveOrders(nextOrders) {
    if (appMode === APP_MODES.SAMPLE) {
      setSampleOrders(nextOrders);
      saveOrdersForMode(APP_MODES.SAMPLE, nextOrders);
    } else {
      setLiveOrders(nextOrders);
      saveOrdersForMode(APP_MODES.LIVE, nextOrders);
    }
  }

  function handleToggleMode() {
    const nextMode =
      appMode === APP_MODES.SAMPLE ? APP_MODES.LIVE : APP_MODES.SAMPLE;
    setAppMode(nextMode);
    saveAppMode(nextMode);
    setSystemNotice(
      nextMode === APP_MODES.LIVE
        ? 'Switched to Live Storage Mode. Your real orders are stored separately from Sample Data.'
        : 'Switched to Sample Data Mode. Viewing isolated sprint demonstration orders.'
    );
  }

  function handleConfirmResetSampleData() {
    const freshSample = createSampleOrders(todayIST, allocationStrategy);
    setSampleOrders(freshSample);
    saveOrdersForMode(APP_MODES.SAMPLE, freshSample);
    setSelectedDate(todayIST);
    setIsResetDialogOpen(false);
    setSystemNotice(
      'Sample data restored to the 5 baseline example order lines (4 accepted, 1 cutoff-rejected).'
    );
  }

  function handleChangeStrategy(nextStrategy) {
    setAllocationStrategy(nextStrategy);
    saveAllocationStrategy(nextStrategy);
    setSystemNotice(
      `Allocation rule for new accepted orders updated to ${
        nextStrategy === ALLOCATION_STRATEGIES.ROUND_ROBIN
          ? 'Round-Robin (Default)'
          : 'Least-Loaded Kitchen'
      }.`
    );
  }

  function handleSubmitOrder({ input, idempotencyKey }) {
    const result = submitOrder({
      input,
      existingOrders: activeOrders,
      clock: activeClock,
      dailyCapacity: DAILY_CAPACITY,
      allocationStrategy,
      idempotencyKey,
    });

    if (result.orders !== activeOrders) {
      updateActiveOrders(result.orders);
    }
    return result;
  }

  function handleCancelOrder({ orderId, reason }) {
    const result = cancelOrder({
      orderId,
      existingOrders: activeOrders,
      reason,
      clock: activeClock,
    });
    if (result.ok) {
      updateActiveOrders(result.orders);
      setSystemNotice(result.message);
    }
    return result;
  }

  const summaryForDate = useMemo(
    () =>
      calculateDashboardSummary({
        orders: activeOrders,
        targetDate: selectedDate,
        dailyCapacity: DAILY_CAPACITY,
      }),
    [activeOrders, selectedDate]
  );

  const valueMetrics = useMemo(
    () =>
      calculateClientValueMetrics({
        orders: activeOrders,
        targetDate: selectedDate,
      }),
    [activeOrders, selectedDate]
  );

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        appMode={appMode}
        onToggleMode={handleToggleMode}
        onRequestResetSampleData={() => setIsResetDialogOpen(true)}
        clockPreset={clockPreset}
        onChangeClockPreset={setClockPreset}
        currentClockDate={activeClock.now()}
      />

      <main className="main-content">
        {systemNotice && (
          <div
            className="alert alert-info no-print"
            role="status"
            aria-live="polite"
            style={{ justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <CheckCircle2 size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{systemNotice}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Dismiss notification"
              onClick={() => setSystemNotice(null)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {activeTab === 'portal' && (
          <OfficePortal
            clock={activeClock}
            summaryForDate={summaryForDate}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            onSubmitOrder={handleSubmitOrder}
          />
        )}

        {activeTab === 'dashboard' && (
          <Dashboard
            summary={summaryForDate}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            allocationStrategy={allocationStrategy}
            onChangeStrategy={handleChangeStrategy}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'orders' && (
          <OrderManagement
            ordersForDate={summaryForDate.ordersForDate}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            onCancelOrder={handleCancelOrder}
          />
        )}

        {activeTab === 'kitchen' && (
          <KitchenDisplay
            summary={summaryForDate}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
          />
        )}

        {activeTab === 'impact' && (
          <BusinessImpact
            metrics={valueMetrics}
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
          />
        )}
      </main>

      <footer className="app-footer">
        SmartMeal · Annapoorna Tiffin Centre, Mysuru · Capacity: 250 Boxes/Day · Cutoff: 10:00 AM
        IST · Storage: Browser localStorage (single-device sprint prototype)
      </footer>

      <ConfirmDialog
        isOpen={isResetDialogOpen}
        title="Reset Sample Data?"
        description="This restores Sample Data Mode to the original 5 demonstration order lines for today and discards any extra sample edits. Live Storage Mode orders will not be affected."
        confirmLabel="Confirm Reset Sample Data"
        cancelLabel="Keep Current Sample Data"
        confirmVariant="primary"
        onConfirm={handleConfirmResetSampleData}
        onClose={() => setIsResetDialogOpen(false)}
      />
    </div>
  );
}

export default App;
