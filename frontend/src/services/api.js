import axios from 'axios';

// Resolve API Base URL from Vite environment variables (supports VITE_API_URL and VITE_API_BASE_URL)
const rawBase =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

// Normalize URL: Ensure endpoint terminates with '/api' without double-slashes
const BASE_URL = rawBase.endsWith('/api')
  ? rawBase
  : `${rawBase.replace(/\/+$/, '')}/api`;

/**
 * Centralized Axios client instance configured for MenuMargin.
 */
const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: Attach JWT Bearer token if present
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('menumargin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to normalize error messages from backend
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    let errorMessage = 'An unexpected server error occurred.';

    if (error.response) {
      const data = error.response.data;

      // Handle 401 Unauthorized: clear expired token
      if (error.response.status === 401) {
        localStorage.removeItem('menumargin_token');
        localStorage.removeItem('menumargin_user');
      }

      if (data && data.message) {
        errorMessage = data.message;
      } else if (data && Array.isArray(data.errors)) {
        errorMessage = data.errors.map((e) => e.message).join(', ');
      } else {
        errorMessage = `Server responded with error status ${error.response.status}.`;
      }

      // Attach detailed error information
      const customError = new Error(errorMessage);
      customError.status = error.response.status;
      customError.data = data;
      return Promise.reject(customError);
    } else if (error.request) {
      errorMessage =
        'No response received from the backend. Please ensure the API server is running on http://localhost:5000.';
      return Promise.reject(new Error(errorMessage));
    }

    return Promise.reject(new Error(error.message || errorMessage));
  }
);

/* ==========================================================================
   Authentication & User APIs (Step 8)
   ========================================================================== */

/**
 * Signs in user with email & password.
 */
export async function loginUser(email, password) {
  const res = await apiClient.post('/auth/login', { email, password });
  if (res.token) {
    localStorage.setItem('menumargin_token', res.token);
    localStorage.setItem('menumargin_user', JSON.stringify(res.user));
  }
  return res;
}

/**
 * Registers a new user account.
 */
export async function registerUser(userData) {
  const res = await apiClient.post('/auth/register', userData);
  if (res.token) {
    localStorage.setItem('menumargin_token', res.token);
    localStorage.setItem('menumargin_user', JSON.stringify(res.user));
  }
  return res;
}

/**
 * Fetches the currently authenticated user's profile.
 */
export async function getCurrentUser() {
  const res = await apiClient.get('/auth/me');
  return res.user;
}

/**
 * Logs out user and discards client session token.
 */
export async function logoutUser() {
  try {
    await apiClient.post('/auth/logout');
  } catch {
    // Ignore backend logout error if server unreachable
  } finally {
    localStorage.removeItem('menumargin_token');
    localStorage.removeItem('menumargin_user');
  }
}

/* ==========================================================================
   Dashboard APIs
   ========================================================================== */

/**
 * Fetches real-time dashboard metrics (recipes, margins, pantry, recent items).
 */
export async function getDashboardStats() {
  const res = await apiClient.get('/dashboard/stats');
  return res.data;
}

/* ==========================================================================
   Ingredient APIs
   ========================================================================== */

/**
 * Fetches all ingredients with optional query filters (?search=, ?category=, ?page=, ?limit=).
 */
export async function getIngredients(params = {}) {
  const res = await apiClient.get('/ingredients', { params });
  return res.data;
}

/**
 * Fetches a single ingredient by ID.
 */
export async function getIngredientById(id) {
  const res = await apiClient.get(`/ingredients/${id}`);
  return res.data;
}

/**
 * Creates a new ingredient record.
 */
export async function createIngredient(ingredientData) {
  const res = await apiClient.post('/ingredients', ingredientData);
  return res.data;
}

/**
 * Updates an existing ingredient by ID.
 */
export async function updateIngredient(id, ingredientData) {
  const res = await apiClient.put(`/ingredients/${id}`, ingredientData);
  return res.data;
}

/**
 * Deletes an ingredient by ID.
 * Returns 409 Conflict if actively used in recipes.
 */
export async function deleteIngredient(id) {
  return await apiClient.delete(`/ingredients/${id}`);
}

/* ==========================================================================
   Recipe APIs
   ========================================================================== */

/**
 * Fetches all recipes with populated ingredients and calculated financials.
 */
export async function getRecipes(params = {}) {
  const res = await apiClient.get('/recipes', { params });
  return res.data;
}

/**
 * Fetches a single recipe by ID with complete ingredient breakdown.
 */
export async function getRecipeById(id) {
  const res = await apiClient.get(`/recipes/${id}`);
  return res.data;
}

/**
 * Creates a new recipe with ingredient references and portions.
 */
export async function createRecipe(recipeData) {
  const res = await apiClient.post('/recipes', recipeData);
  return res.data;
}

/**
 * Updates an existing recipe by ID and recalculates financials.
 */
export async function updateRecipe(id, recipeData) {
  const res = await apiClient.put(`/recipes/${id}`, recipeData);
  return res.data;
}

/**
 * Deletes a recipe by ID.
 */
export async function deleteRecipe(id) {
  return await apiClient.delete(`/recipes/${id}`);
}

/**
 * Fetches ingredient price sensitivity analysis and margin simulation for a recipe.
 */
export async function getRecipeSensitivity(id, targetMargin = 70) {
  const res = await apiClient.get(`/recipes/${id}/sensitivity`, {
    params: { targetMargin },
  });
  return res.data;
}

/**
 * Fetches comprehensive recipe cost analysis with ingredient normalization & target margin recommendations.
 */
export async function getRecipeCostAnalysis(id, targetMargin = 70) {
  const res = await apiClient.get(`/recipes/${id}/cost-analysis`, {
    params: { targetMargin },
  });
  return res.data;
}

/**
 * Forces a real-time recalculation of a recipe with the latest database market prices.
 */
export async function recalculateRecipe(id, targetMargin = 70) {
  const res = await apiClient.post(`/recipes/${id}/recalculate`, { targetMargin });
  return res.data;
}

/**
 * Retrieves the recommended selling price for a target margin percentage.
 */
export async function getRecommendedPrice(id, targetMargin = 70) {
  const res = await apiClient.get(`/recipes/${id}/recommended-price`, {
    params: { targetMargin },
  });
  return res.data;
}

/* ==========================================================================
   Price Impact & Historical Analytics APIs (Step 6)
   ========================================================================== */

/**
 * Fetches aggregated price impact dashboard data including summary metrics,
 * monthly trends, and rule-based smart insights.
 */
export async function getPriceImpactSummary(targetMargin = 70) {
  const res = await apiClient.get('/impact/summary', {
    params: { targetMargin },
  });
  return res.data;
}

/**
 * Simulates a hypothetical ingredient price change in-memory across all referencing recipes.
 */
export async function simulatePriceImpact({ ingredientId, simulatedPrice, targetMargin = 70 }) {
  const res = await apiClient.post('/impact/simulate', {
    ingredientId,
    simulatedPrice,
    targetMargin,
  });
  return res.data;
}

/**
 * Retrieves recipes affected by an ingredient with before/after comparison deltas.
 */
export async function getAffectedRecipes(ingredientId, simulatedPrice = null, targetMargin = 70) {
  const params = { targetMargin };
  if (simulatedPrice !== null) params.simulatedPrice = simulatedPrice;
  const res = await apiClient.get(`/impact/affected-recipes/${ingredientId}`, { params });
  return res.data;
}

/**
 * Fetches recent chronological price history events across all ingredients.
 */
export async function getAllPriceHistory(limit = 50) {
  const res = await apiClient.get('/ingredients/price-history', {
    params: { limit },
  });
  return res.data;
}

/**
 * Fetches chronological price changes for a specific ingredient.
 */
export async function getIngredientPriceHistory(ingredientId) {
  const res = await apiClient.get(`/ingredients/${ingredientId}/price-history`);
  return res.data;
}

/* ==========================================================================
   Advanced Analytics & Business Intelligence APIs (Step 7)
   ========================================================================== */

/**
 * Fetches executive analytics dashboard overview KPIs and extremes.
 */
export async function getAnalyticsOverview(targetMargin = 70) {
  const res = await apiClient.get('/analytics/overview', {
    params: { targetMargin },
  });
  return res.data;
}

/**
 * Fetches detailed recipe profitability matrix with margin status tiers.
 */
export async function getProfitabilityAnalysis(params = {}) {
  const res = await apiClient.get('/analytics/profitability', { params });
  return res.data;
}

/**
 * Fetches recorded sales performance and aggregated revenue metrics.
 */
export async function getSalesAnalytics(period = '30d', startDate = null, endDate = null) {
  const params = { period };
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const res = await apiClient.get('/analytics/sales', { params });
  return res.data;
}

/**
 * Fetches BCG Menu Engineering Matrix based on sales quantities and margin tiers.
 */
export async function getMenuEngineeringMatrix(params = {}) {
  const res = await apiClient.get('/analytics/menu-engineering', { params });
  return res.data;
}

/**
 * Fetches ingredient raw material spending and consumption derived from dish sales.
 */
export async function getIngredientSpending(params = {}) {
  const res = await apiClient.get('/analytics/ingredients', { params });
  return res.data;
}

/**
 * Fetches daily/monthly trend metrics for revenue, gross profit, and margin trajectories.
 */
export async function getAnalyticsTrends(params = {}) {
  const res = await apiClient.get('/analytics/trends', { params });
  return res.data;
}

/* ==========================================================================
   Sales Transaction APIs (Step 7)
   ========================================================================== */

/**
 * Records a verified dish sale transaction in MongoDB.
 */
export async function recordSale(saleData) {
  const res = await apiClient.post('/sales', saleData);
  return res.data;
}

/**
 * Lists chronological sales transactions with pagination and date filters.
 */
export async function listSales(params = {}) {
  const res = await apiClient.get('/sales', { params });
  return res.data;
}

/* ==========================================================================
   Business Reports Download APIs (Step 7)
   ========================================================================== */

/**
 * Downloads business reports in CSV or PDF format directly via browser blob.
 * @param {'profitability' | 'sales'} type
 * @param {'csv' | 'pdf'} format
 * @param {object} params
 */
export async function downloadReport(type = 'profitability', format = 'csv', params = {}) {
  const url = `${BASE_URL}/reports/${type}`;
  const token = localStorage.getItem('menumargin_token');
  const response = await axios.get(url, {
    params: { ...params, format },
    responseType: 'blob',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    timeout: 30000,
  });

  const mimeType = format === 'pdf' ? 'application/pdf' : 'text/csv';
  const blob = new Blob([response.data], { type: mimeType });
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('download', `MenuMargin_${type}_report_${dateStr}.${format}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

/* ==========================================================================
   System Health APIs
   ========================================================================== */

export async function getHealthStatus() {
  return await apiClient.get('/health');
}

export async function getDatabaseHealth() {
  return await apiClient.get('/health/db');
}

export default apiClient;
