import React from 'react';
import {
  UtensilsCrossed,
  ClipboardList,
  LayoutDashboard,
  ChefHat,
  TrendingUp,
  RotateCcw,
  Clock,
  Database,
} from 'lucide-react';
import { APP_MODES } from '../domain/constants.js';
import { formatISTTime, isBeforeCutoff } from '../utils/clock.js';

const NAV_ITEMS = [
  { id: 'portal', label: 'Office Portal', icon: UtensilsCrossed },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'kitchen', label: 'Kitchen View', icon: ChefHat },
  { id: 'impact', label: 'Business Impact', icon: TrendingUp },
];

export function Navbar({
  activeTab,
  onSelectTab,
  appMode,
  onToggleMode,
  onRequestResetSampleData,
  clockPreset,
  onChangeClockPreset,
  currentClockDate,
}) {
  const isSample = appMode === APP_MODES.SAMPLE;
  const isWindowOpen = isBeforeCutoff(currentClockDate);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-row">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <UtensilsCrossed size={20} />
            </div>
            <div>
              <h1 className="brand-title">SmartMeal</h1>
              <p className="brand-subtitle">Annapoorna Tiffin Centre, Mysuru</p>
            </div>
          </div>

          <div className="topbar-controls">
            <span
              className={`mode-banner-pill ${isSample ? 'sample' : 'live'}`}
              data-testid="mode-indicator"
            >
              <Database size={14} aria-hidden="true" />
              {isSample ? 'Sample Data Mode' : 'Live Storage Mode'}
            </span>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onToggleMode}
            >
              {isSample ? 'Switch to Live Mode' : 'Switch to Sample Mode'}
            </button>

            {isSample && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onRequestResetSampleData}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Reset Sample Data
              </button>
            )}
          </div>
        </div>

        <div className="clock-bar" aria-label="IST Clock and Cutoff Control">
          <div className="clock-bar-group">
            <Clock size={14} aria-hidden="true" />
            <strong>IST Clock:</strong>
            <span className="tabular-nums" data-testid="ist-clock-display">
              {formatISTTime(currentClockDate)} IST
            </span>
            <span
              className={`status-dot ${isWindowOpen ? 'open' : 'closed'}`}
              aria-hidden="true"
            />
            <span>
              Same-day window:{' '}
              <strong>{isWindowOpen ? 'Open (before 10:00 AM IST)' : 'Closed (≥ 10:00 AM IST)'}</strong>
            </span>
          </div>

          <div className="clock-bar-group">
            <label htmlFor="clock-preset-select" style={{ fontWeight: 600 }}>
              Demo Clock:
            </label>
            <select
              id="clock-preset-select"
              aria-label="Demo Clock Simulation"
              className="clock-select"
              value={clockPreset}
              onChange={(e) => onChangeClockPreset(e.target.value)}
            >
              <option value="live">Real System IST</option>
              <option value="09:30">Demo: 09:30 AM IST (Open)</option>
              <option value="09:59">Demo: 09:59 AM IST (Last Minute)</option>
              <option value="10:00">Demo: 10:00 AM IST (Exact Cutoff)</option>
              <option value="10:01">Demo: 10:01 AM IST (Closed)</option>
            </select>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-tab ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
              >
                <Icon size={16} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
