# MenuMargin – Menu Cost and Margin Planner

> **Student:** MANISH BNR  
> **USN:** 2102508599  
> **Project:** MenuMargin – Recipe Cost & Gross Margin Management System  
> **Course:** Backend Development CIA-II  
> **Repository:** Full-Stack Node.js / Express / MongoDB / React Application  

---

## 📖 1. Project Overview

### Problem Statement
Small food businesses, cafes, and cloud kitchens frequently set retail menu prices based on guesswork or market imitation without understanding true ingredient costs, changing portion sizes, or supplier price fluctuations. As raw material prices surge, restaurant owners suffer severe gross margin erosion without knowing which ingredients are responsible.

### Solution
**MenuMargin** provides automated recipe food-cost calculations, serving-cost estimation, and gross margin planning. It pairs live ingredient purchase prices with precise recipe grammages to derive true per-portion food costs.

### 🌟 Differentiating Innovation: Ingredient Price Sensitivity Analysis
MenuMargin automatically identifies a dish's **top cost drivers** (e.g. Paneer and Butter accounting for >70% of preparation expenses) and provides interactive sensitivity simulations (**+10%**, **+25%**, **+50%** price surges). It quantifies exact gross margin erosion ($\Delta$) and outputs the **suggested retail menu price** required to preserve a target gross margin (e.g., 70%).

---

## 🛠️ 2. Technology Stack

| Layer | Technologies & Tools |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router v7, Lucide Icons, Axios |
| **Backend** | Node.js (v24), Express.js (v5), JavaScript (ES Modules) |
| **Database** | MongoDB Atlas Cloud, Mongoose ODM (v9) |
| **Validation** | Zod (v4) Schema Validation & Sanitization |
| **Design System** | Dark Navy SaaS UI inspired by Linear, Stripe & Vercel (`#0B1020`, `#111827`, `#151D30`, `#8B5CF6`, `#22C55E`) |
| **Testing** | Automated REST API Test Suite (`backend/src/tests/apiTest.js`), Unit Converter Test Suite, E2E Integration Suite |

---

## 📐 3. Mathematical & Financial Formulas

All recipe financials are calculated by the central financial engine in [`calculationService.js`](backend/src/services/calculationService.js):

1. **Automated Unit Conversion:**
   $$\text{Converted Quantity} = \text{Recipe Quantity} \times \left(\frac{\text{Recipe Unit Factor}}{\text{Base Unit Factor}}\right)$$
   *(e.g., 200g of an ingredient priced at ₹350/kg converts to $0.20\text{ kg} \times ₹350 = ₹70.00$)*

2. **Total Recipe Preparation Cost:**
   $$\text{Total Prep Cost} = \sum_{i=1}^{n} \left(\text{PricePerUnit}_i \times \text{ConvertedQuantity}_i\right)$$

3. **Cost Per Serving:**
   $$\text{Cost Per Serving} = \frac{\text{Total Prep Cost}}{\text{Servings}}$$

4. **Gross Profit Per Serving:**
   $$\text{Gross Profit} = \text{Selling Price} - \text{Cost Per Serving}$$

5. **Gross Margin Percentage:**
   $$\text{Gross Margin \%} = \left(\frac{\text{Selling Price} - \text{Cost Per Serving}}{\text{Selling Price}}\right) \times 100$$

6. **Target Margin Selling Price Recommendation:**
   $$\text{Suggested Selling Price} = \frac{\text{New Cost Per Serving}}{1 - (\text{Target Margin \%} / 100)}$$

7. **Sales Transaction Performance (Step 7):**
   $$\text{Total Revenue} = \text{QuantitySold} \times \text{SellingPrice}$$
   $$\text{Total Cost (COGS)} = \text{QuantitySold} \times \text{CostPerServing}$$
   $$\text{Realized Gross Profit} = \text{Total Revenue} - \text{Total Cost}$$
   $$\text{Realized Margin \%} = \left(\frac{\text{Realized Gross Profit}}{\text{Total Revenue}}\right) \times 100$$

8. **Kasavana & Smith Menu Engineering Matrix (BCG Classification):**
   $$\text{Popularity Benchmark} = 0.70 \times \left(\frac{\text{Total Portions Sold}}{\text{Total Active Dishes}}\right)$$
   $$\text{Profitability Benchmark} = 70.0\% \quad (\text{Target Gross Margin})$$
   - ⭐ **Stars:** High Sales Volume ($\ge \text{Benchmark}$) & High Gross Margin ($\ge 70\%$)
   - 🐎 **Plowhorses:** High Sales Volume ($\ge \text{Benchmark}$) & Low Gross Margin ($< 70\%$)
   - 🧩 **Puzzles:** Low Sales Volume ($< \text{Benchmark}$) & High Gross Margin ($\ge 70\%$)
   - 🐕 **Dogs:** Low Sales Volume ($< \text{Benchmark}$) & Low Gross Margin ($< 70\%$)

9. **Raw Material Consumption & Spend (Step 7):**
   $$\text{Ingredient Consumption}_i = \sum_{r \in \text{Sales}} \left(\text{PortionsSold}_r \times \text{Grammage}_{r,i}\right)$$
   $$\text{Wholesale Expenditure}_i = \text{Ingredient Consumption}_i \times \text{PricePerBaseUnit}_i$$

---

## 📁 4. Project Directory Structure

```
MenuMargin/
├── README.md                           # Complete Project Documentation
├── .gitignore                          # Global git exclusions (.env, node_modules)
│
├── frontend/                           # React + Vite Application
│   ├── .env                            # VITE_API_BASE_URL=http://localhost:5000/api
│   ├── .env.example                    # Environment template
│   ├── package.json                    # Frontend dependencies (React 19, Axios, Lucide)
│   ├── vite.config.js                  # Tailwind CSS v4 Vite integration
│   ├── index.html                      # HTML root with Google Fonts (Inter)
│   └── src/
│       ├── main.jsx                    # React mount + BrowserRouter
│       ├── App.jsx                     # Route definitions
│       ├── index.css                   # Design tokens & dark navy styles
│       ├── components/
│       │   ├── Sidebar.jsx             # Collapsible 250px sidebar & mobile drawer
│       │   ├── Header.jsx              # Top bar with greeting, date, notifications, profile
│       │   ├── StatCard.jsx            # Dynamic metric card with theme variants
│       │   ├── PageHeader.jsx          # Reusable header with title, subtitle & action buttons
│       │   ├── Button.jsx              # Reusable button with variants (primary, secondary, etc.)
│       │   ├── SearchBar.jsx           # Debounced search bar with clear button
│       │   ├── SectionCard.jsx         # Elevated card with header and actions
│       │   └── EmptyState.jsx          # Reusable empty state component
│       ├── layouts/
│       │   └── MainLayout.jsx          # Persistent shell layout
│       ├── pages/
│       │   ├── Dashboard.jsx           # Live overview, metrics, recent dishes, pantry table
│       │   ├── Ingredients.jsx         # CRUD inventory table with Add/Edit modals
│       │   ├── Recipes.jsx             # Recipe cards with dynamic formula builder modal
│       │   ├── Analytics.jsx           # Advanced Analytics, BCG Matrix, Sales & Sensitivity Simulator
│       │   └── PriceImpact.jsx         # Step 6 Dedicated Price Impact & Volatility Intelligence
│       └── services/
│           └── api.js                  # Centralized Axios client with error interceptors
│
└── backend/                            # Express.js REST API
    ├── .env                            # PORT=5000, MONGODB_URI (Atlas)
    ├── .env.example                    # Environment template with credentials masked
    ├── package.json                    # Backend dependencies & npm scripts
    └── src/
        ├── app.js                      # Express application, CORS, logger, routers
        ├── server.js                   # MongoDB connection & HTTP listener
        ├── config/
        │   └── db.js                   # Mongoose connection with Node 24 DNS resolution
        ├── controllers/
        │   ├── healthController.js     # Health checks & database ping
        │   ├── ingredientController.js # Full CRUD, search, filter, pagination, 409 safe delete
        │   ├── recipeController.js     # Full CRUD, formula validation, sensitivity API
        │   ├── dashboardController.js  # Live aggregate analytics summary
        │   ├── analyticsController.js  # Step 7 Executive overview, profitability, BCG & trends
        │   └── reportController.js     # Step 7 PDF and RFC 4180 CSV report generators
        ├── middleware/
        │   ├── validate.js             # Zod validation middleware
        │   ├── logger.js               # HTTP request latency logger
        │   └── errorHandler.js         # Centralized error handler & URI credential sanitizer
        ├── models/
        │   ├── Ingredient.js           # Ingredient Mongoose schema + unique indexes
        │   ├── Recipe.js               # Recipe Mongoose schema with embedded ingredient items
        │   ├── PriceHistory.js         # Immutable price fluctuation audit logs (Step 6)
        │   └── Sale.js                 # Transaction-level dish sales & COGS snapshots (Step 7)
        ├── routes/
        │   ├── health.js               # GET /api/health, GET /api/health/db
        │   ├── ingredients.js          # /api/ingredients (GET, POST, PUT, DELETE, /price-history)
        │   ├── recipes.js              # /api/recipes (GET, POST, PUT, DELETE, /cost-analysis, /recalculate)
        │   ├── dashboard.js            # GET /api/dashboard/stats
        │   ├── impact.js               # /api/impact (GET /summary, POST /simulate, GET /affected-recipes)
        │   ├── analytics.js            # /api/analytics (GET /overview, /profitability, /sales, /menu-engineering, /ingredients, /trends)
        │   ├── sales.js                # /api/sales (POST to log transaction, GET chronological sales)
        │   └── reports.js              # /api/reports (GET /profitability, GET /sales - CSV & PDF)
        ├── seeds/
        │   └── seed.js                 # Idempotent database seeder (18 ingredients, 5 recipes, 13 price logs, 155 sales)
        ├── services/
        │   ├── recipeCalculationService.js # Authoritative financial math, costing & margin engine
        │   ├── priceImpactService.js   # Non-destructive simulations & historical tracking
        │   ├── analyticsService.js     # Step 7 BCG Matrix, sales math & pantry consumption
        │   ├── reportService.js        # Step 7 PDFKit streams & CSV formatting
        │   └── calculationService.js   # Re-export wrapper for backward compatibility
        ├── utils/
        │   ├── unitConverter.js        # Automated mass, volume & count unit converter
        │   └── validationSchemas.js    # Strict Zod validation schemas
        └── tests/
            ├── analyticsTest.js         # 19 Step 7 Analytics, BCG Matrix & Report tests
            ├── priceImpactTest.js       # 14 Step 6 price impact & simulation test cases
            ├── calculationEngineTest.js # 22 Step 5 financial engine test cases
            ├── apiTest.js              # 23 automated REST API test cases
            ├── unitConverter.test.js   # Unit conversion test suite
            ├── recipeBuilderTest.js    # Recipe creation & dynamic dropdown tests
            └── e2eWorkflowTest.js      # Full-stack end-to-end integration test
```

---

## 📡 5. REST API Documentation

### Health & Diagnostics
| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/health` | Server status and MongoDB Atlas connection details | `200` |
| `GET` | `/api/health/db` | Active admin database ping command | `200`, `503` |

### Dashboard Analytics
| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/dashboard/stats` | Live summary: `totalRecipes`, `totalIngredients`, `avgGrossMargin`, `avgCostPerServing`, recent recipes, ingredient overview | `200` |

### Ingredients (`/api/ingredients`)
| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/ingredients` | Lists ingredients with search (`?search=`), category filter (`?category=`), and pagination (`?page=1&limit=20`) | `200` |
| `POST` | `/api/ingredients` | Creates new ingredient with strict Zod validation and duplicate name prevention | `201`, `400`, `409` |
| `GET` | `/api/ingredients/:id` | Retrieves single ingredient by 24-character hexadecimal ObjectId | `200`, `400`, `404` |
| `PUT` | `/api/ingredients/:id` | Updates ingredient prices/units with partial Zod validation; refreshes recipes | `200`, `400`, `404`, `409` |
| `DELETE` | `/api/ingredients/:id` | **Foreign-Key Safe:** Returns `409 Conflict` if actively referenced in any recipe | `200`, `400`, `404`, `409` |

### Recipes (`/api/recipes`)
| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/recipes` | Lists all recipes populated with ingredient details and calculated costs | `200` |
| `POST` | `/api/recipes` | Creates recipe; validates that all referenced ingredient IDs exist in MongoDB | `201`, `400`, `409` |
| `GET` | `/api/recipes/:id` | Retrieves single recipe with populated ingredient breakdown and financials | `200`, `400`, `404` |
| `GET` | `/api/recipes/:id/cost-analysis` | **Step 5 Cost Engine:** Comprehensive normalized ingredient breakdown, food cost %, gross margin %, warnings, and target selling price recommendations | `200`, `400`, `404` |
| `POST` | `/api/recipes/:id/recalculate` | **Step 5 Fresh Engine:** Forces dynamic re-fetch and recalculation using current MongoDB ingredient market prices | `200`, `400`, `404` |
| `GET` | `/api/recipes/:id/recommended-price` | **Step 5 Price Recommendation:** Returns recommended selling price and difference for a target gross margin | `200`, `400`, `404` |
| `GET` | `/api/recipes/:id/sensitivity` | **Differentiating Feature:** Calculates price surge scenarios (+10%, +25%, +50%), identifies top cost drivers, and outputs target selling prices | `200`, `400`, `404` |
| `PUT` | `/api/recipes/:id` | Updates portion quantities or selling prices; recalculates financials | `200`, `400`, `404`, `409` |
| `DELETE` | `/api/recipes/:id` | Deletes a recipe | `200`, `400`, `404` |

### Price Impact & Volatility Intelligence (`/api/impact`)
| Method | Endpoint | Description | Status Codes |
|---|---|---|---|
| `GET` | `/api/impact/summary` | Live volatility metrics, monthly increase/decrease counts, and rule-based insights | `200` |
| `POST` | `/api/impact/simulate` | **Non-Destructive Simulator:** In-memory recipe cost and margin impact without DB mutation | `200`, `400` |
| `GET` | `/api/impact/affected-recipes/:ingredientId` | Lists all dishes referencing ingredient with before/after comparison deltas | `200`, `400`, `404` |
| `GET` | `/api/ingredients/price-history` | Recent price change audit log entries | `200` |
| `GET` | `/api/ingredients/:id/price-history` | Chronological price changes for specific ingredient | `200`, `400`, `404` |

---

## 🧪 6. Testing & Quality Verification

### Running All Automated Tests

From the `backend` directory:

```bash
# 1. Run the unified master test runner across all Steps 3–8 (97 Assertions)
npm run test:all

# Or run individual test suites:
npm run test:security     # Step 8: Bcrypt, JWT, RBAC (401/403), Helmet, NoSQL Injection, 413 limits (19 tests)
npm run test:analytics    # Step 7: BCG Menu Engineering, Sales Math, Reports (19 tests)
npm run test:impact       # Step 6: Price Impact Analysis & Simulations (14 tests)
npm run test:engine       # Step 5: Advanced Cost Calculation Engine (22 tests)
npm test                  # Steps 3 & 4: REST API CRUD & Foreign-Key Integrity (23 tests)
node src/tests/unitConverter.test.js # Unit Converter verification suite
```

### Verified Test Results Summary
```text
=============================================================
🏁 FINAL SUMMARY: 5 / 5 Test Suites Passed (100% Success Rate)
=============================================================
  ✅ Step 8: Production Security & Audit Tests (19 / 19 Passed)
  ✅ Step 7: Advanced Analytics & BI Tests     (19 / 19 Passed)
  ✅ Step 6: Price Impact Analysis Tests      (14 / 14 Passed)
  ✅ Step 5: Advanced Cost Engine Tests       (22 / 22 Passed)
  ✅ Steps 3 & 4: REST API & Integration Tests (23 / 23 Passed)
=============================================================
🎉 TOTAL: 97 Automated Test Assertions Verified | 0 Failed
=============================================================
```

---

## 🚀 7. Installation & Quickstart Guide

### Prerequisites
- Node.js v18+ (tested on Node.js v24)
- MongoDB Atlas cluster account (or local MongoDB)

### Step 1: Configure Environment Variables
Inside `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.b6plp9f.mongodb.net/menumargin?retryWrites=true&w=majority
JWT_SECRET=menumargin_super_secret_jwt_key_2026_ci_grade_secure
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

Inside `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Step 2: Install & Start Backend
```bash
cd backend
npm install
npm run seed     # Seeds 18 ingredients, 5 recipes, 13 price logs, 155 sales, and default users
npm start        # Starts secure API server on http://localhost:5000
```

### Step 3: Install & Start Frontend
```bash
cd frontend
npm install
npm run dev      # Launches modern SaaS dashboard on http://localhost:5173
```

### 🔑 Default Demonstration Accounts
| Role | Email | Password | Privileges |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@menumargin.com` | `Admin@Password123` | Full access: Delete ingredients, manage recipes, sales & user roles |
| **Manager** | `manager@menumargin.com` | `Manager@Password123` | Create/edit recipes, manage ingredients, record sales, export reports |
| **Chef** | `chef@menumargin.com` | `Chef@Password123` | Formulate & update recipes, view ingredient costs (restricted from deleting) |

---

## 🎓 8. College Project Submission Metadata

- **Student:** MANISH BNR
- **USN:** 2102508599
- **Course:** Backend Development CIA-II
- **Project Title:** MenuMargin – Menu Cost and Margin Planner
- **Database:** MongoDB Atlas (`menumargin`)
- **Key Modules Submitted:**
  1. Full-Stack Scaffolding & Tailwind v4 Dark SaaS Architecture
  2. MongoDB Atlas Integration with DNS SRV Resolution & Connection Health Guards
  3. Zod-Validated REST APIs with Foreign-Key Safeguards
  4. Decimal-Safe Financial Calculation Engine & Unit Converter
  5. Interactive Differentiating Ingredient Price Sensitivity Simulator
  6. Historical Price Fluctuation Audit Logs & Non-Destructive Impact Simulator
  7. Advanced Analytics, BCG Menu Engineering (Kasavana & Smith), Sales Management & PDF/CSV Reports
  8. Production Security (OWASP Top 10), JWT/Bcrypt Authentication, RBAC, Helmet, Rate Limiting & Performance Optimization (97 Tests Passed)
  9. Production Cloud Deployment (Vercel Frontend + Render Backend + MongoDB Atlas Cloud) & [DEPLOYMENT.md](DEPLOYMENT.md)
  6. Historical Price Fluctuation Audit Logs & Non-Destructive Impact Simulator
  7. Advanced Analytics, BCG Menu Engineering (Kasavana & Smith), Sales Management & PDF/CSV Reports
  8. Production Security (OWASP Top 10), JWT/Bcrypt Authentication, RBAC, Helmet, Rate Limiting & Performance Optimization (97 Tests Passed)
  9. Production Cloud Deployment (Vercel Frontend + Render Backend + MongoDB Atlas Cloud) & [DEPLOYMENT.md](DEPLOYMENT.md)
