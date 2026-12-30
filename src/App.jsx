import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Companies = lazy(() => import('./pages/Companies'));
const CompanyDetail = lazy(() => import('./pages/CompanyDetail'));
const CompanySettings = lazy(() => import('./pages/CompanySettings'));
const Modules = lazy(() => import('./pages/Modules'));
const Users = lazy(() => import('./pages/Users'));
const Plans = lazy(() => import('./pages/Plans'));
const Analytics = lazy(() => import('./pages/Analytics'));
const AiUsage = lazy(() => import('./pages/AiUsage'));
const Logs = lazy(() => import('./pages/Logs'));
const Settings = lazy(() => import('./pages/Settings'));

const PageFallback = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', color: '#64748b' }}>
    Loading...
  </div>
);

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<Dashboard />} />
              
              <Route path="companies">
                <Route index element={<Companies />} />
                <Route path=":id" element={<CompanyDetail />} />
                <Route path=":id/settings" element={<CompanySettings />} />
                <Route path=":id/modules" element={<Modules />} />
              </Route>

              <Route path="users" element={<Users />} />
              <Route path="plans" element={<Plans />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="ai-usage" element={<AiUsage />} />
              <Route path="logs" element={<Logs />} />
              <Route path="settings" element={<Settings />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
};

// sample line added for CI/CD check

//added sample line2 for checking again

export default App;
