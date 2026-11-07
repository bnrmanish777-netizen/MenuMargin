import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import MainLayout from './layouts/MainLayout.jsx';

// Performance Optimization: Route-based lazy loading
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Recipes = lazy(() => import('./pages/Recipes.jsx'));
const Ingredients = lazy(() => import('./pages/Ingredients.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));
const PriceImpact = lazy(() => import('./pages/PriceImpact.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));

// Fallback loading indicator
function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#8B5CF6] border-t-transparent animate-spin" />
        <span className="text-xs text-slate-400 font-medium tracking-wide">Loading workspace...</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Authentication Route */}
          <Route path="/login" element={<Login />} />

          {/* Application Shell Routes */}
          <Route element={<MainLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/ingredients" element={<Ingredients />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/price-impact" element={<PriceImpact />} />
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
