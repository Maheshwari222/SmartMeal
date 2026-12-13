# SmartMeal — Intelligent Lunch Order & Kitchen Management System

SmartMeal is a full-stack-structured React web application built for **Annapoorna Tiffin Centre, Mysuru** as part of the Digital Innovators Summer AI Internship 2027 project sprint. It replaces error-prone WhatsApp ordering and manual phone tallies with deterministic cutoff enforcement, automated Veg/Non-Veg aggregation, capacity protection, and two-kitchen allocation.

---

## 1. Client Problem

**Client:** Annapoorna Tiffin Centre, Mysuru  
**Daily Scale:** ~250 lunch boxes across two kitchens (**Kitchen A** and **Kitchen B**)

Operational pain points in the manual workflow:
- Offices send daily lunch orders via WhatsApp messages.
- Orders arriving at or after **10:00 AM IST** create preparation confusion.
- The manager manually adds up Veg and Non-Veg counts across messages.
- Kitchen staff receive totals over phone calls, leading to transcription mistakes.
- Counting errors occur roughly **1 in every 20 working days**, affecting **~15 boxes** per incident at **₹80** per wasted box.

---

## 2. Solution Architecture

SmartMeal cleanly separates **pure business logic** from **React UI components** and browser persistence:

```text
smartmeal/
├── .github/workflows/
│   ├── ci.yml                 # Automated install, Vitest run, and Vite build on push/PR
│   └── deploy.yml             # Optional secret-safe manual Netlify deployment workflow
├── netlify.toml               # Netlify build & SPA redirect rules
├── package.json               # Project dependencies and npm scripts
├── package-lock.json          # Lockfile for deterministic npm ci installs
├── vite.config.js             # Vite & Vitest configuration
├── pitch.pdf                  # 9-slide presentation deck with live app screenshots
├── README.md                  # Project & evaluation documentation
├── src/
│   ├── domain/
│   │   ├── constants.js       # Capacity (250), cutoff (10:00 AM IST), kitchens, baseline metrics
│   │   ├── kitchenAllocator.js# Deterministic round-robin (default) & least-loaded allocation
│   │   ├── orderService.js    # Validation, duplicate guard, cutoff, capacity, cancel, summary
│   │   └── valueCalculator.js # Baseline exposure & live simulated impact metrics
│   ├── utils/
│   │   ├── clock.js           # Asia/Kolkata (IST) clock abstraction & testable fixed clock
│   │   └── storage.js         # Isolated localStorage persistence for Sample vs Live modes
│   ├── data/
│   │   └── sampleData.js      # Sprint demo sample dataset & reset factory
│   ├── components/
│   │   ├── Navbar.jsx         # Navigation, Sample/Live mode toggle, IST Demo Clock
│   │   ├── ConfirmDialog.jsx  # Accessible shared modal for cancel & safe reset actions
│   │   ├── OfficePortal.jsx   # Order intake form with inline validation & receipt card
│   │   ├── Dashboard.jsx      # KPI metrics, dietary/kitchen load bars, Kitchen A/B cards
│   │   ├── OrderManagement.jsx# Search, filters, audit reasons, cancel with confirmation
│   │   ├── KitchenDisplay.jsx # Mobile-first & print-ready prep sheets for Kitchen A & B
│   │   └── BusinessImpact.jsx # Baseline exposure vs simulated application results
│   └── test/                  # Vitest + React Testing Library test suites
```

---

## 3. Technology Stack

- **Frontend:** React 18, Vite, JavaScript (ES Modules), HTML5, CSS3
- **Icons:** Lucide React
- **Testing:** Vitest, React Testing Library, `@testing-library/jest-dom`, `jsdom`
- **Persistence:** Browser `localStorage` (zero paid APIs, zero API keys required)
- **CI/CD & Hosting:** GitHub Actions, Netlify

---

## 4. Installation & Local Setup

### Prerequisites
- Node.js 20+ (tested on Node v24)
- npm 10+

### Install Dependencies
```bash
cd smartmeal
npm install
```

### Run Locally
```bash
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Run Automated Tests
```bash
npm test
```

### Build for Production
```bash
npm run build
npm run preview
```

---

## 5. Application Features

### A. Office Order Portal
- Collects **Office Name**, **Contact Person**, **Food Type (Veg / Non-Veg)**, **Quantity**, and **Order Date**.
- Rejects empty fields, zero/negative/decimal quantities, and past dates.
- Enforces a strict **10:00 AM IST** cutoff (`Asia/Kolkata`) for same-day orders using a testable clock abstraction (`createSystemClock` / `createFixedClock`).
- Prevents accidental duplicate submissions via an idempotency key and rapid-repeat guard.
- Includes an **IST Demo Clock** selector in the header (`Real System IST`, `09:30 AM`, `09:59 AM`, `10:00 AM`, `10:01 AM`) so evaluators can test cutoff boundaries at any time of day.

### B. Kitchen Management Dashboard
- Displays **Total Accepted Boxes**, **Total Veg Boxes**, **Total Non-Veg Boxes**, **Accepted Orders**, **Rejected Orders**, and **Remaining Capacity (out of 250)**.
- Allocates accepted orders between **Kitchen A** and **Kitchen B** using **Round-Robin** by default (configurable to **Least-Loaded**), always keeping each order intact in one kitchen.
- Enforces the 250-box daily limit and rejects overflow orders with clear remaining-capacity messages.

### C. Order Management
- Lists orders for the selected date with office name, food category, quantity, IST submission time, assigned kitchen, and status (`Accepted`, `Rejected`, `Cancelled`).
- Supports search by office/contact/ID and filtering by food category, status, and kitchen.
- Allows managers to cancel an accepted order via a confirmation dialog; cancelled orders are excluded from all kitchen and capacity totals.

### D. Kitchen Display
- Mobile-readable view showing **Kitchen A** and **Kitchen B** totals, Veg prep quantities, Non-Veg prep quantities, and numbered office order lists.

### E. Sample Data Mode
- Runs in a clearly labelled **Sample Data Mode** isolated from **Live Storage Mode** in `localStorage`.
- Preloaded with the client example orders (including `Hebbal Software Office` as separate Veg and Non-Veg order lines and `Law College Office` rejected at `10:04 AM IST`).
- Includes a one-click **Reset Sample Data** button.

---

## 6. Business Value Calculations

### Baseline Estimated Exposure (Client-Reported)
- Daily production: `250` lunch boxes/day
- Error frequency: `1` incorrect-count day in every `20` working days
- Boxes affected per error day: `15` boxes
- Cost per wasted box: `₹80`

**Arithmetic (assuming 20 working days per month):**
- Exposure per affected day: `15 × ₹80 = ₹1,200`
- Expected affected days per month: `20 ÷ 20 = 1 day`
- Potential monthly waste exposure: `1 × ₹1,200 = ₹1,200/month`
- Potential annual waste exposure: `₹1,200 × 12 = ₹14,400/year`

These values represent estimated baseline exposure based on the client-reported problem, not verified savings or guaranteed financial benefits. 
The **Business Impact** page clearly separates:
1. **Baseline Business Problem** (static client-reported arithmetic above),
2. **Simulated Application Results** (live figures from active orders),
3. **Potential Financial Benefit (Illustrative)**—without claiming guaranteed savings or fabricating real-world financial results, and
4. **Assumptions & Scope Boundaries** (keeping time-saved assumptions strictly separate from `₹80` box-waste exposure, and disclosing unavailable historical logs).

---

## 7. Assumptions & Limitations

- **Client-Side Persistence Only:** Orders are stored in browser `localStorage` for zero-cost sprint demonstration. There is no shared multi-user backend or real-time cross-device synchronization in this version.
- **Same-Day Cutoff Scope:** The 10:00 AM IST cutoff applies to orders for the current IST date (`orderDate === todayIST`). Advance orders for future dates are accepted until daily capacity (250 boxes) is reached.
- **Single-Browser Demo Clock:** The header Demo Clock simulates IST timestamps client-side for evaluation convenience and defaults to Real System IST.

---

## 8. Screenshots & Pitch Deck

Live screenshots captured from the built application are embedded in [pitch.pdf](./pitch.pdf) (Slides 4, 5, and 7):
- **Office Order Portal:** Cutoff banner, capacity indicator, Veg/Non-Veg selector, and receipt confirmation.
- **Kitchen Management Dashboard:** 6 KPI cards, dietary/kitchen balance bars, and Kitchen A vs Kitchen B breakdowns.
- **Order Management:** Filterable table with cancellation confirmation modal.
- **Kitchen View:** Mobile-first (`430px`) and print-ready prep sheet for Kitchen A and Kitchen B.
- **Business Impact:** Baseline vs simulated vs assumptions comparison cards.
> - **Business Impact:** Baseline vs simulated comparison cards.

---

## 9. Deployment Instructions (Netlify & GitHub Actions)

### Continuous Integration
`.github/workflows/ci.yml` automatically runs `npm ci`, `npm test`, and `npm run build` on every push or pull request to `main`/`master`.

### Deploy to Netlify (Recommended: Git Integration)
1. Push the `smartmeal` project to a GitHub repository.
2. Log in to [Netlify](https://www.netlify.com/) and click **Add new site → Import an existing project**.
3. Connect your GitHub repository.
4. Netlify automatically detects `netlify.toml` (`npm run build`, publish directory `dist`, SPA fallback redirect).
5. Click **Deploy site**.

*(Optional)* To trigger deployments manually from GitHub Actions using `.github/workflows/deploy.yml`, add `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` as encrypted GitHub Repository Secrets and run the workflow via **Actions → Deploy to Netlify → Run workflow**.

---

## 10. AI Tools Used

- **Antigravity**
- **ChatGPT**
