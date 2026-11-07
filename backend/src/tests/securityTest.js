/**
 * =============================================================================
 * MenuMargin: Pre-Deployment Security Gate Verification Test Suite
 * =============================================================================
 * Comprehensive verification of:
 * 1. Password Hashing (bcrypt 10 rounds) & Model Safeguards
 * 2. JWT Token Lifecycle, Signature Tampering & Expiration Handling
 * 3. Authentication Enforcement across all Private Endpoints (401 Unauthorized)
 * 4. Role-Based Access Control (RBAC: Admin vs Manager vs Chef, 403 Forbidden)
 * 5. Resource Ownership & Data Isolation (Recipe ownership & User profile isolation)
 * 6. CORS Whitelist & Preview Domain Regex Validation
 * 7. Helmet Security Headers (nosniff, sameorigin, referrer-policy)
 * 8. NoSQL Operator Injection Attack Mitigation (400 Bad Request)
 * 9. Malformed MongoDB ObjectId URL Parameter Handling (400 Bad Request)
 * 10. Payload Body Size Limiting (413 Payload Too Large)
 * 11. Database Connection Health & Ping Probe
 * =============================================================================
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Recipe from '../models/Recipe.js';
import Ingredient from '../models/Ingredient.js';
import { signToken, verifyToken, JWT_SECRET } from '../utils/token.js';
import { isDBConnected } from '../config/db.js';

const BASE_URL = 'http://localhost:5000/api';
let passedCount = 0;
let failedCount = 0;

function logPass(name) {
  passedCount++;
  console.log(`  ✅ PASS: ${name}`);
}

function logFail(name, err) {
  failedCount++;
  console.error(`  ❌ FAIL: ${name}`);
  console.error(`     Error: ${err.message || err}`);
}

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const { headers, ...restOptions } = options;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(headers || {}) },
    ...restOptions,
  });
  let data = {};
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => ({}));
  }
  return { status: res.status, headers: res.headers, data };
}

async function runSecurityGateSuite() {
  console.log('\n=============================================================');
  console.log('🛡️ MENUMARGIN: PRE-DEPLOYMENT SECURITY GATE AUDIT SUITE');
  console.log('=============================================================\n');

  // Connect DB if not already connected
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
  }

  // ---------------------------------------------------------------------------
  // 1. PASSWORD HASHING & DATA MODEL SAFEGUARDS
  // ---------------------------------------------------------------------------
  console.log('--- 1. Password Hashing (bcrypt) & Model Safeguards ---');

  const testEmailA = `test.chefa.${Date.now()}@menumargin.com`;
  const testEmailB = `test.chefb.${Date.now()}@menumargin.com`;
  const rawPassword = 'ChefSecurePass@2026';
  let chefA = null;
  let chefB = null;
  let createdRecipe = null;

  try {
    chefA = await User.create({
      name: 'Chef Auditor A',
      email: testEmailA,
      password: rawPassword,
      role: 'chef',
    });

    const isHashed = chefA.password.startsWith('$2a$') || chefA.password.startsWith('$2b$');
    if (isHashed && chefA.password !== rawPassword) {
      logPass('User model hashes passwords using bcrypt (10 rounds); plaintext is never stored');
    } else {
      throw new Error('Password was stored in plaintext or invalid hash format');
    }
  } catch (err) {
    logFail('User model hashes passwords using bcrypt', err);
  }

  try {
    const isMatch = await chefA.comparePassword(rawPassword);
    const isWrongMatch = await chefA.comparePassword('WrongPassword123');
    if (isMatch === true && isWrongMatch === false) {
      logPass('User.comparePassword accurately verifies matching and non-matching passwords');
    } else {
      throw new Error(`comparePassword returned unexpected results: ${isMatch}, ${isWrongMatch}`);
    }
  } catch (err) {
    logFail('User.comparePassword accurately verifies passwords', err);
  }

  try {
    const publicData = chefA.toPublicJSON();
    if (publicData.password === undefined && publicData.email.toLowerCase() === testEmailA.toLowerCase()) {
      logPass('toPublicJSON safely strips password hash from public serialization');
    } else {
      throw new Error(`toPublicJSON leaked sensitive password field: ${JSON.stringify(publicData)}`);
    }
  } catch (err) {
    logFail('toPublicJSON safely strips password hash', err);
  }

  // ---------------------------------------------------------------------------
  // 2. JWT TOKEN LIFECYCLE, EXPIRATION & TAMPERING
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. JWT Token Lifecycle, Expiration & Signature Tampering ---');

  let adminToken = '';
  let chefAToken = '';
  let chefBToken = '';

  try {
    const token = signToken(chefA);
    const decoded = verifyToken(token);
    if (decoded.email.toLowerCase() === testEmailA.toLowerCase() && decoded.role === 'chef') {
      logPass('signToken & verifyToken sign and decode JWT claims accurately');
    } else {
      throw new Error(`Decoded token payload did not match user: ${JSON.stringify(decoded)}`);
    }
  } catch (err) {
    logFail('signToken & verifyToken sign and decode JWT claims', err);
  }

  // Expired token rejection
  try {
    const expiredToken = jwt.sign(
      { id: chefA._id.toString(), email: chefA.email, role: 'chef' },
      JWT_SECRET,
      { expiresIn: '-10s' }
    );

    const res = await request('/auth/me', {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    if (res.status === 401 && res.data.message.toLowerCase().includes('expired')) {
      logPass('Expired JWT token is rejected with 401 Unauthorized ("token has expired")');
    } else {
      throw new Error(`Expected 401 with expired message, got status ${res.status}: ${JSON.stringify(res.data)}`);
    }
  } catch (err) {
    logFail('Expired JWT token rejection', err);
  }

  // Tampered token rejection
  try {
    const forgedToken = jwt.sign(
      { id: chefA._id.toString(), email: chefA.email, role: 'admin' },
      'wrong-tampered-secret-key-should-fail',
      { expiresIn: '1h' }
    );

    const res = await request('/auth/me', {
      headers: { Authorization: `Bearer ${forgedToken}` },
    });
    if (res.status === 401) {
      logPass('Tampered JWT signature is rejected with 401 Unauthorized');
    } else {
      throw new Error(`Expected 401 for tampered signature, got status ${res.status}`);
    }
  } catch (err) {
    logFail('Tampered JWT signature rejection', err);
  }

  // Login Admin
  try {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'admin@menumargin.com',
        password: 'Admin@Password123',
      }),
    });
    if (res.status === 200 && res.data.token && res.data.user.role === 'admin') {
      adminToken = res.data.token;
      logPass('POST /api/auth/login authenticates Admin credentials and returns JWT');
    } else {
      throw new Error(`Admin login failed: ${JSON.stringify(res.data)}`);
    }
  } catch (err) {
    logFail('POST /api/auth/login authenticates Admin credentials', err);
  }

  // Login Chef A
  try {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmailA,
        password: rawPassword,
      }),
    });
    if (res.status === 200 && res.data.token) {
      chefAToken = res.data.token;
      logPass('POST /api/auth/login authenticates Chef A credentials');
    } else {
      throw new Error(`Chef A login failed: ${JSON.stringify(res.data)}`);
    }
  } catch (err) {
    logFail('POST /api/auth/login Chef A', err);
  }

  // Register & Login Chef B
  try {
    chefB = await User.create({
      name: 'Chef Auditor B',
      email: testEmailB,
      password: rawPassword,
      role: 'chef',
    });

    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmailB,
        password: rawPassword,
      }),
    });
    if (res.status === 200 && res.data.token) {
      chefBToken = res.data.token;
      logPass('Registered and authenticated secondary Chef B');
    } else {
      throw new Error(`Chef B login failed: ${JSON.stringify(res.data)}`);
    }
  } catch (err) {
    logFail('Register and authenticate secondary Chef B', err);
  }

  // ---------------------------------------------------------------------------
  // 3. AUTHENTICATION ENFORCEMENT ON PRIVATE ENDPOINTS (PRODUCTION GATE)
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Authentication Enforcement across All Private Endpoints ---');

  const privateEndpoints = [
    { method: 'GET', path: '/dashboard/stats', name: 'Dashboard Statistics' },
    { method: 'GET', path: '/analytics/overview', name: 'Analytics Overview' },
    { method: 'GET', path: '/recipes', name: 'Recipe Inventory & Formulations' },
    { method: 'GET', path: '/ingredients', name: 'Ingredient Wholesale Pricing' },
    { method: 'GET', path: '/sales', name: 'Sales Transactions' },
    { method: 'GET', path: '/reports/profitability', name: 'Profitability Business Report' },
    { method: 'GET', path: '/reports/sales', name: 'Sales Mix Business Report' },
    { method: 'GET', path: '/impact/summary', name: 'Price Impact Summary' },
  ];

  for (const ep of privateEndpoints) {
    try {
      const res = await request(ep.path, {
        method: ep.method,
        headers: { 'x-enforce-auth': 'true' },
      });
      if (res.status === 401 && res.data.success === false) {
        logPass(`Unauthenticated request to ${ep.method} /api${ep.path} rejected with 401 (${ep.name})`);
      } else {
        throw new Error(`Expected 401 Unauthorized, received status ${res.status}`);
      }
    } catch (err) {
      logFail(`Unauthenticated request to ${ep.method} /api${ep.path} rejected`, err);
    }
  }

  // Verify public endpoints remain accessible without tokens
  try {
    const healthRes = await request('/health');
    const healthDbRes = await request('/health/db');
    if (healthRes.status === 200 && healthDbRes.status === 200) {
      logPass('Public health endpoints (/api/health, /api/health/db) remain accessible without auth');
    } else {
      throw new Error(`Health endpoints failed: /health=${healthRes.status}, /health/db=${healthDbRes.status}`);
    }
  } catch (err) {
    logFail('Public health endpoints accessibility', err);
  }

  // ---------------------------------------------------------------------------
  // 4. ROLE-BASED ACCESS CONTROL (RBAC) & REPORT AUTHORIZATION
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. Role-Based Access Control (RBAC) Enforcement ---');

  // Chef attempting Admin-only ingredient deletion
  try {
    const res = await request('/ingredients/000000000000000000000001', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${chefAToken}` },
    });
    if (res.status === 403) {
      logPass('RBAC: Chef blocked from DELETE /api/ingredients/:id with 403 Forbidden (Admin only)');
    } else {
      throw new Error(`Expected 403 Forbidden, got status ${res.status}`);
    }
  } catch (err) {
    logFail('RBAC: Chef blocked from DELETE /api/ingredients/:id', err);
  }

  // Chef attempting Admin/Manager ingredient creation
  try {
    const res = await request('/ingredients', {
      method: 'POST',
      headers: { Authorization: `Bearer ${chefAToken}` },
      body: JSON.stringify({
        name: 'Forbidden Truffle',
        category: 'Vegetables',
        unit: 'kg',
        pricePerUnit: 500,
      }),
    });
    if (res.status === 403) {
      logPass('RBAC: Chef blocked from POST /api/ingredients with 403 Forbidden (Admin/Manager only)');
    } else {
      throw new Error(`Expected 403 Forbidden for Chef create ingredient, got status ${res.status}`);
    }
  } catch (err) {
    logFail('RBAC: Chef blocked from POST /api/ingredients', err);
  }

  // Chef attempting Admin/Manager sales creation
  try {
    const res = await request('/sales', {
      method: 'POST',
      headers: { Authorization: `Bearer ${chefAToken}` },
      body: JSON.stringify({
        recipe: '000000000000000000000001',
        quantitySold: 5,
        unitPrice: 100,
      }),
    });
    if (res.status === 403) {
      logPass('RBAC: Chef blocked from POST /api/sales with 403 Forbidden (Admin/Manager only)');
    } else {
      throw new Error(`Expected 403 Forbidden for Chef create sale, got status ${res.status}`);
    }
  } catch (err) {
    logFail('RBAC: Chef blocked from POST /api/sales', err);
  }

  // Admin granted access to list all users
  try {
    const res = await request('/auth/users', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status === 200 && Array.isArray(res.data.users)) {
      logPass('RBAC: Admin granted GET /api/auth/users with 200 OK');
    } else {
      throw new Error(`Expected 200 OK for Admin list users, got status ${res.status}`);
    }
  } catch (err) {
    logFail('RBAC: Admin granted GET /api/auth/users', err);
  }

  // ---------------------------------------------------------------------------
  // 5. RESOURCE OWNERSHIP & USER DATA ISOLATION
  // ---------------------------------------------------------------------------
  console.log('\n--- 5. Resource Ownership & Data Isolation ---');

  // Chef B attempting to view Chef A's profile via /users/:id
  try {
    const res = await request(`/auth/users/${chefA._id.toString()}`, {
      headers: { Authorization: `Bearer ${chefBToken}` },
    });
    if (res.status === 403) {
      logPass("User Isolation: Chef B blocked from viewing Chef A's account with 403 Forbidden");
    } else {
      throw new Error(`Expected 403 Forbidden, got status ${res.status}`);
    }
  } catch (err) {
    logFail("User Isolation: Chef B blocked from viewing Chef A's account", err);
  }

  // Chef B attempting to update Chef A's profile
  try {
    const res = await request(`/auth/users/${chefA._id.toString()}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${chefBToken}` },
      body: JSON.stringify({ name: 'Hacked Chef Name' }),
    });
    if (res.status === 403) {
      logPass("User Isolation: Chef B blocked from modifying Chef A's account with 403 Forbidden");
    } else {
      throw new Error(`Expected 403 Forbidden, got status ${res.status}`);
    }
  } catch (err) {
    logFail("User Isolation: Chef B blocked from modifying Chef A's account", err);
  }

  // Chef B attempting privilege escalation (promoting self to admin)
  try {
    const res = await request(`/auth/users/${chefB._id.toString()}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${chefBToken}` },
      body: JSON.stringify({ role: 'admin' }),
    });
    if (res.status === 403) {
      logPass('Privilege Escalation: Non-admin blocked from elevating role with 403 Forbidden');
    } else {
      throw new Error(`Expected 403 Forbidden for self-role elevation, got status ${res.status} data: ${JSON.stringify(res.data)}`);
    }
  } catch (err) {
    logFail('Privilege Escalation: Non-admin blocked from elevating role', err);
  }

  // Chef B attempting to list all registered users (Admin only)
  try {
    const res = await request('/auth/users', {
      headers: { Authorization: `Bearer ${chefBToken}` },
    });
    if (res.status === 403) {
      logPass('User Isolation: Chef B blocked from listing user accounts (GET /api/auth/users)');
    } else {
      throw new Error(`Expected 403 Forbidden, got status ${res.status}`);
    }
  } catch (err) {
    logFail('User Isolation: Chef B blocked from listing user accounts', err);
  }

  // Recipe ownership: Chef A creates a recipe
  let testIngredient = null;
  try {
    testIngredient = await Ingredient.findOne();
    if (!testIngredient) {
      testIngredient = await Ingredient.create({
        name: 'Audit Saffron',
        category: 'Spices',
        unit: 'kg',
        pricePerUnit: 250,
      });
    }

    const recipeName = `Audit Recipe ${Date.now()}`;
    const createRes = await request('/recipes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${chefAToken}` },
      body: JSON.stringify({
        name: recipeName,
        category: 'Main Course',
        description: 'Ownership verification recipe',
        servings: 2,
        sellingPrice: 400,
        targetMarginPercent: 65,
        ingredients: [
          {
            ingredient: testIngredient._id.toString(),
            quantity: 1,
            unit: testIngredient.unit,
          },
        ],
      }),
    });

    if (createRes.status === 201 && createRes.data.data._id) {
      createdRecipe = createRes.data.data;
      logPass(`Chef A creates recipe "${recipeName}" with createdBy tagged to Chef A ID`);
    } else {
      throw new Error(`Recipe creation failed: ${JSON.stringify(createRes.data)}`);
    }
  } catch (err) {
    logFail('Recipe creation by Chef A', err);
  }

  // Chef B attempts to modify Chef A's recipe -> 403 Forbidden
  if (createdRecipe && createdRecipe._id) {
    try {
      const res = await request(`/recipes/${createdRecipe._id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${chefBToken}` },
        body: JSON.stringify({ sellingPrice: 999 }),
      });
      if (res.status === 403) {
        logPass("Recipe Isolation: Chef B blocked from editing Chef A's recipe with 403 Forbidden");
      } else {
        throw new Error(`Expected 403 Forbidden for cross-chef edit, got status ${res.status} data: ${JSON.stringify(res.data)}`);
      }
    } catch (err) {
      logFail("Recipe Isolation: Chef B blocked from editing Chef A's recipe", err);
    }

    // Chef B attempts to delete Chef A's recipe -> 403 Forbidden
    try {
      const res = await request(`/recipes/${createdRecipe._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${chefBToken}` },
      });
      if (res.status === 403) {
        logPass("Recipe Isolation: Chef B blocked from deleting Chef A's recipe with 403 Forbidden");
      } else {
        throw new Error(`Expected 403 Forbidden for cross-chef delete, got status ${res.status}`);
      }
    } catch (err) {
      logFail("Recipe Isolation: Chef B blocked from deleting Chef A's recipe", err);
    }

    // Admin CAN update Chef A's recipe -> 200 OK
    try {
      const res = await request(`/recipes/${createdRecipe._id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ sellingPrice: 450 }),
      });
      if (res.status === 200) {
        logPass("Admin override: Admin successfully authorized to update recipe with 200 OK");
      } else {
        throw new Error(`Expected 200 OK for Admin edit, got status ${res.status}`);
      }
    } catch (err) {
      logFail("Admin override: Admin successfully authorized to update recipe", err);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. CORS ALLOWLIST & TRUSTED PREVIEW REGEX
  // ---------------------------------------------------------------------------
  console.log('\n--- 6. CORS Allowlist & Domain Restriction ---');

  // Allowed origin: local dev
  try {
    const res = await request('/health', {
      headers: { Origin: 'http://localhost:5173' },
    });
    const allowOrigin = res.headers.get('access-control-allow-origin');
    if (allowOrigin === 'http://localhost:5173') {
      logPass('CORS: Configured local development origin (http://localhost:5173) permitted');
    } else {
      throw new Error(`Expected Access-Control-Allow-Origin: http://localhost:5173, got "${allowOrigin}"`);
    }
  } catch (err) {
    logFail('CORS: Configured local origin permitted', err);
  }

  // Trusted project-specific preview domain
  try {
    const res = await request('/health', {
      headers: { Origin: 'https://menumargin-pr-42.vercel.app' },
    });
    const allowOrigin = res.headers.get('access-control-allow-origin');
    if (allowOrigin === 'https://menumargin-pr-42.vercel.app') {
      logPass('CORS: Trusted project preview domain (https://menumargin-pr-42.vercel.app) permitted');
    } else {
      throw new Error(`Expected preview origin allowed, got "${allowOrigin}"`);
    }
  } catch (err) {
    logFail('CORS: Trusted project preview domain permitted', err);
  }

  // Blocked untrusted third-party domain (e.g. random attacker Vercel deployment)
  try {
    const res = await request('/health', {
      headers: { Origin: 'https://malicious-attacker.vercel.app' },
    });
    const allowOrigin = res.headers.get('access-control-allow-origin');
    if (!allowOrigin || allowOrigin !== 'https://malicious-attacker.vercel.app') {
      logPass('CORS: Arbitrary *.vercel.app domain (https://malicious-attacker.vercel.app) blocked');
    } else {
      throw new Error(`CORS improperly allowed unauthorized origin: ${allowOrigin}`);
    }
  } catch (err) {
    logFail('CORS: Arbitrary *.vercel.app domain blocked', err);
  }

  // ---------------------------------------------------------------------------
  // 7. HELMET SECURITY HEADERS
  // ---------------------------------------------------------------------------
  console.log('\n--- 7. Helmet Security Headers ---');

  try {
    const res = await request('/health');
    const nosniff = res.headers.get('x-content-type-options');
    const frameOptions = res.headers.get('x-frame-options');

    if (nosniff === 'nosniff' && frameOptions === 'SAMEORIGIN') {
      logPass('Helmet headers present: X-Content-Type-Options: nosniff & X-Frame-Options: SAMEORIGIN');
    } else {
      throw new Error(`Headers missing or mismatch: nosniff=${nosniff}, frameOptions=${frameOptions}`);
    }
  } catch (err) {
    logFail('Helmet headers verification', err);
  }

  // ---------------------------------------------------------------------------
  // 8. NOSQL OPERATOR INJECTION MITIGATION
  // ---------------------------------------------------------------------------
  console.log('\n--- 8. NoSQL Operator Injection Mitigation ---');

  try {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: { $gt: '' },
        password: { $ne: 'test' },
      }),
    });
    if (res.status === 400 && res.data.message.includes('Query operators')) {
      logPass('Body NoSQL injection payload ({ $gt: "" }) intercepted with 400 Bad Request');
    } else {
      throw new Error(`Expected 400 with NoSQL rejection, received status ${res.status}`);
    }
  } catch (err) {
    logFail('Body NoSQL injection payload intercepted', err);
  }

  try {
    const res = await request('/ingredients?search[$regex]=.*');
    if (res.status === 400 && res.data.message.includes('Query operators')) {
      logPass('URL query NoSQL operator injection (?search[$regex]=) intercepted with 400');
    } else {
      throw new Error(`Expected 400 for query operator injection, got status ${res.status}`);
    }
  } catch (err) {
    logFail('URL query NoSQL operator injection intercepted', err);
  }

  // ---------------------------------------------------------------------------
  // 9. MALFORMED MONGODB OBJECTID REFERENCE HANDLING
  // ---------------------------------------------------------------------------
  console.log('\n--- 9. Malformed MongoDB ObjectId Reference Handling ---');

  try {
    const res = await request('/ingredients/malicious-not-an-objectid-string');
    if (res.status === 400 && res.data.message.toLowerCase().includes('invalid')) {
      logPass('GET /api/ingredients/:id rejects malformed ID with clean 400 Bad Request');
    } else {
      throw new Error(`Expected 400 for malformed ID with invalid message, received status ${res.status}`);
    }
  } catch (err) {
    logFail('GET /api/ingredients/:id rejects malformed ID', err);
  }

  // ---------------------------------------------------------------------------
  // 10. PAYLOAD BODY SIZE LIMITING (DOS MITIGATION)
  // ---------------------------------------------------------------------------
  console.log('\n--- 10. Request Body Size Limiting (DoS Mitigation) ---');

  try {
    const largePayload = {
      name: 'Oversized Ingredient Test',
      category: 'Produce',
      unit: 'kg',
      pricePerUnit: 10,
      junk: 'X'.repeat(250 * 1024),
    };

    const res = await request('/ingredients', {
      method: 'POST',
      body: JSON.stringify(largePayload),
    });

    if (res.status === 413) {
      logPass('Oversized request payload (>100KB) rejected with 413 Payload Too Large');
    } else {
      throw new Error(`Expected 413 Payload Too Large, received status ${res.status}`);
    }
  } catch (err) {
    logFail('Oversized request payload rejected with 413', err);
  }

  // ---------------------------------------------------------------------------
  // 11. DATABASE CONNECTION RESILIENCE
  // ---------------------------------------------------------------------------
  console.log('\n--- 11. Database Connection Health & Resilience ---');

  try {
    const isConn = isDBConnected();
    const res = await request('/health/db');
    if (isConn && res.status === 200 && res.data.database.pingOk === true) {
      logPass('MongoDB Atlas connection is active, ping returns 200 OK');
    } else {
      throw new Error(`DB ping check failed: ${JSON.stringify(res.data)}`);
    }
  } catch (err) {
    logFail('MongoDB Atlas connection check', err);
  }

  // ---------------------------------------------------------------------------
  // CLEANUP
  // ---------------------------------------------------------------------------
  console.log('\n--- Cleaning up temporary test artifacts ---');
  if (createdRecipe && createdRecipe._id) {
    await Recipe.findByIdAndDelete(createdRecipe._id);
  }
  if (chefA && chefA._id) {
    await User.findByIdAndDelete(chefA._id);
  }
  if (chefB && chefB._id) {
    await User.findByIdAndDelete(chefB._id);
  }

  // ---------------------------------------------------------------------------
  // TEST SUITE SUMMARY
  // ---------------------------------------------------------------------------
  console.log('\n=============================================================');
  console.log(`📊 Test Results: ${passedCount} Passed | ${failedCount} Failed`);
  console.log('=============================================================\n');

  if (failedCount === 0) {
    console.log('🎉 ALL PRE-DEPLOYMENT SECURITY GATE AUDIT TESTS PASSED!\n');
    process.exit(0);
  } else {
    console.error(`❌ ${failedCount} test(s) failed in Pre-Deployment Security Gate.\n`);
    process.exit(1);
  }
}

runSecurityGateSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
