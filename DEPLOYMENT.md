# MenuMargin — Production Deployment Guide

> **System:** MenuMargin – Recipe Cost & Gross Margin Management Platform  
> **Architecture:** Decoupled SaaS (Vercel Frontend + Render Backend + MongoDB Atlas Cloud)  
> **Author:** MANISH BNR (USN: 2102508599)  
> **Course:** Backend Development CIA-II  
> **Last Updated:** November 7, 2026  

---

## 📋 1. Prerequisites

Before beginning deployment, ensure you have:
1. **GitHub / Git Provider:** A repository hosting the MenuMargin source code.
2. **MongoDB Atlas Account:** A free M0 cloud cluster configured on [mongodb.com/atlas](https://www.mongodb.com/atlas).
3. **Render Account:** A free web service account on [render.com](https://render.com).
4. **Vercel Account:** A free developer account on [vercel.com](https://vercel.com).
5. **Node.js Environment:** Node.js v18+ (tested and verified on Node.js v24).

---

## 🗄️ 2. MongoDB Atlas Database Setup

### Step 2.1: Create Cluster & Database
1. Log in to [MongoDB Atlas](https://cloud.mongodb.com).
2. Create an **M0 Free Tier** cluster (recommended region: `ap-south-1` Mumbai or `us-east-1` N. Virginia).
3. Cluster name: `menumargin-cluster` (or default `Cluster0`).

### Step 2.2: Create Database User
1. Navigate to **Security** → **Database Access** → **Add New Database User**.
2. Authentication Method: **Password**.
3. Username: `menumargin_admin` (or your choice).
4. Password: Generate a strong, alphanumeric password (e.g. 24 characters). Avoid special characters like `@`, `/`, or `:` in the password to prevent URI encoding issues.
5. Database User Privileges: **Read and write to any database** (or restrict to `menumargin`).

### Step 2.3: Configure Network Access
1. Navigate to **Security** → **Network Access** → **Add IP Address**.
2. For cloud deployments on Render, choose **Allow Access From Anywhere** (`0.0.0.0/0`).
3. Add a description: `Render and Vercel cloud services`.
4. Click **Confirm**.

### Step 2.4: Copy Connection String
1. Navigate to **Database** → **Connect** → **Drivers** (Node.js).
2. Copy the connection URI:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxxxx.mongodb.net/menumargin?retryWrites=true&w=majority
   ```
3. Replace `<username>` and `<password>` with your database user credentials.

### Step 2.5: Seed Initial Realistic Data
From your local terminal, run the database seeder to populate realistic market ingredients, formulations, price history, sales transactions, and user accounts:
```bash
cd backend
npm run seed
```
This populates:
- 18 realistic pantry ingredients
- 5 standardized recipes (Paneer Butter Masala, Veg Fried Rice, Dal Tadka, Aloo Paratha, Maggi)
- 13 historical price volatility events
- 155 sales transactions for BCG matrix analysis
- 3 default role accounts (Admin, Manager, Chef)

---

## 🚀 3. Render Backend Deployment

Render hosts the Node.js Express REST API as a cloud Web Service.

### Option A: Automatic Blueprint Deployment (Recommended)
This repository includes a [`render.yaml`](render.yaml) file at the root.
1. Log in to [Render Dashboard](https://dashboard.render.com).
2. Click **New +** → **Blueprint**.
3. Connect your GitHub repository.
4. Render detects `render.yaml` and sets up the service automatically.
5. Provide the required secret environment variable: `MONGODB_URI`.
6. Click **Apply**.

---

### Option B: Manual Web Service Creation
1. In the Render Dashboard, click **New +** → **Web Service**.
2. Connect your Git repository.
3. Configure the service settings:
   | Setting | Value |
   | :--- | :--- |
   | **Name** | `menumargin-backend` |
   | **Region** | Oregon (US West) or closest region |
   | **Root Directory** | `backend` |
   | **Environment** | `Node` |
   | **Branch** | `main` |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |
   | **Plan** | Free |
   | **Health Check Path** | `/api/health` |

4. Under **Advanced** → **Environment Variables**, add the following:

   | Key | Value | Description |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Enables production error masking & performance optimizations |
   | `PORT` | `10000` | Port assigned by Render |
   | `MONGODB_URI` | `mongodb+srv://...` | Your MongoDB Atlas connection URI |
   | `JWT_SECRET` | *(64-char random hex)* | Cryptographic secret for signing tokens |
   | `JWT_EXPIRES_IN` | `7d` | Token validity lifetime |
   | `AUTH_ENFORCED` | `true` | Enforces mandatory JWT authentication on all private API endpoints |
   | `CORS_ORIGIN` | `https://menumargin.vercel.app` | Deployed Vercel frontend URL (comma-separated if multiple) |

5. Click **Create Web Service**.
6. Wait for the build and deployment to complete.
7. Once deployed, note your Render backend URL:
   `https://menumargin-backend.onrender.com`

---

## 🌐 4. Vercel Frontend Deployment

Vercel hosts the React + Vite single-page application.

### Step 4.1: Import Project into Vercel
1. Log in to [Vercel](https://vercel.com).
2. Click **Add New...** → **Project**.
3. Import your Git repository.

### Step 4.2: Configure Build & Output Settings
In the Project Configuration screen:
- **Framework Preset:** `Vite`
- **Root Directory:** Click **Edit** and select `frontend`.
- **Build Command:** `npm run build` (or default `vite build`)
- **Output Directory:** `dist`
- **Install Command:** `npm install`

### Step 4.3: Add Environment Variables
Under the **Environment Variables** section, add:

| Key | Value | Notes |
| :--- | :--- | :--- |
| `VITE_API_URL` | `https://menumargin-backend.onrender.com/api` | Render backend URL + `/api` |
| `VITE_API_BASE_URL` | `https://menumargin-backend.onrender.com/api` | Backup alias |

> **Important:** The URL must point to your live Render backend and include `/api`.

### Step 4.4: Deploy
1. Click **Deploy**.
2. Vercel will install dependencies, run `vite build`, and assign a production URL (e.g. `https://menumargin.vercel.app`).
3. Client-side routing is handled by [`frontend/vercel.json`](frontend/vercel.json), ensuring that refreshing on sub-paths (`/recipes`, `/analytics`, `/price-impact`) loads `/index.html` cleanly without 404 errors.

---

## 🔄 5. Post-Deployment Cross-Linking (CORS Handshake)

Now that both frontend and backend URLs are known:
1. Go back to your **Render Dashboard** → `menumargin-backend` → **Environment**.
2. Update `CORS_ORIGIN` with your exact Vercel URL:
   ```text
   CORS_ORIGIN=https://menumargin.vercel.app
   ```
3. Click **Save Changes**. Render will automatically redeploy the service.

---

## 🔑 6. Default Demonstration Accounts

Once deployed, authenticate using the pre-seeded credentials:

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| 👑 **Admin** | `admin@menumargin.com` | `Admin@Password123` | Full administrative control: Delete ingredients, manage recipes, sales & user roles |
| 📊 **Manager** | `manager@menumargin.com` | `Manager@Password123` | Operational access: Recipe formulation, inventory price changes, sales logging, and reports |
| 👨‍🍳 **Chef** | `chef@menumargin.com` | `Chef@Password123` | Culinary access: Create and update recipes, view food costs (restricted from deleting) |

*(Quick-login buttons on the `/login` page allow one-click role switching for college grading demonstrations.)*

---

## ✅ 7. Post-Deployment Verification Checklist

Execute these checks after deployment to verify end-to-end functionality:

- [ ] **1. API Health Probe:**
  Visit `https://<render-app>.onrender.com/api/health`. Should return `200 OK` with `status: "healthy"`.
- [ ] **2. Database Connectivity:**
  Visit `https://<render-app>.onrender.com/api/health/db`. Should return `200 OK` with `database.pingOk: true`.
- [ ] **3. Security Headers:**
  Inspect response headers. Verify `X-Content-Type-Options: nosniff` and `X-Frame-Options: SAMEORIGIN` are present.
- [ ] **4. SPA Direct Navigation:**
  Navigate directly to `https://<vercel-app>.vercel.app/analytics` in browser address bar and press Enter. The page must render without a 404 error.
- [ ] **5. User Authentication:**
  Log in using the Admin account. Confirm the top header shows the `ADMIN` role badge and user name.
- [ ] **6. Recipe Cost Engine:**
  Open Recipes page. Confirm cost per serving, gross profit, and gross margin % calculate dynamically.
- [ ] **7. Price Impact Simulator:**
  Open Price Impact page. Run a +25% wholesale price surge on Paneer. Verify margin drops and recommended selling prices render.
- [ ] **8. BCG Menu Engineering:**
  Open Analytics page. Verify dishes are categorized into ⭐ Stars, 🐎 Plowhorses, 🧩 Puzzles, and 🐕 Dogs based on sales volume.
- [ ] **9. Sales Recording:**
  Click "Record Sale", select a dish, log 2 portions, and submit. Verify success toast and instant metric updates.
- [ ] **10. Report Downloads:**
  Click "PDF Report" and "Profit CSV". Confirm files download directly to your computer.

---

## ⚠️ 8. Common Deployment Errors & Troubleshooting

### Issue 1: Render Free Tier "Cold Start" Delay
- **Symptom:** First request after 15 minutes of inactivity takes 40–50 seconds.
- **Cause:** Free tier Web Services spin down when idle.
- **Fix:** Wait for the instance to warm up. For production zero-downtime, upgrade Render to the Starter plan ($7/mo) or set up a free health-check pinger (e.g. UptimeRobot) calling `/api/health` every 10 minutes.

### Issue 2: CORS Blocked Error in Browser Console
- **Symptom:** `Access to fetch at '...' from origin '...' has been blocked by CORS policy`.
- **Cause:** `CORS_ORIGIN` in Render does not match the frontend domain.
- **Fix:** In Render environment variables, ensure `CORS_ORIGIN` matches your exact Vercel domain (e.g. `https://menumargin.vercel.app` without a trailing slash).

### Issue 3: 404 on Refresh in Vercel
- **Symptom:** Visiting `/recipes` directly gives `404: NOT_FOUND`.
- **Cause:** Client-side routing not rewritten to `index.html`.
- **Fix:** Verify [`frontend/vercel.json`](frontend/vercel.json) exists with rewrite rule `{"source": "/(.*)", "destination": "/index.html"}`.

### Issue 4: MongoDB Atlas Connection Failure (`MongooseServerSelectionError`)
- **Symptom:** `MongoServerSelectionError: connection timed out`.
- **Cause:** Render server IP is not whitelisted in MongoDB Atlas.
- **Fix:** In MongoDB Atlas → **Network Access**, ensure `0.0.0.0/0` (Allow from anywhere) is active.

### Issue 5: Missing or Misconfigured API URL on Frontend
- **Symptom:** Frontend displays "Failed to connect to MenuMargin API" or makes requests to `localhost:5000`.
- **Cause:** `VITE_API_URL` environment variable not set in Vercel.
- **Fix:** Add `VITE_API_URL=https://<your-render-url>.onrender.com/api` in Vercel Project Settings → Environment Variables, then trigger a redeploy.

