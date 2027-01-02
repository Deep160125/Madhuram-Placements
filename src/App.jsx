import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import { ModalProvider } from './context/ModalContext.jsx';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import IndustriesPage from './pages/IndustriesPage.jsx';
import BfsiPage from './pages/BfsiPage.jsx';
import BankingPage from './pages/BankingPage.jsx';
import InsurancePage from './pages/InsurancePage.jsx';
import HireTalentPage from './pages/HireTalentPage.jsx';
import JobsPage from './pages/JobsPage.jsx';
import JobDetailPage from './pages/JobDetailPage.jsx';
import ApplyPage from './pages/ApplyPage.jsx';
import InsightsPage from './pages/InsightsPage.jsx';
import FaqsPage from './pages/FaqsPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage.jsx';
import TermsPage from './pages/TermsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';
import VerifyEmailPage from './pages/auth/VerifyEmailPage.jsx';
import ProfilePage from './pages/account/ProfilePage.jsx';
import CandidateDashboardPage from './pages/account/CandidateDashboardPage.jsx';
import ReferrerDashboardPage from './pages/account/ReferrerDashboardPage.jsx';
import AdminDashboardPage from './pages/account/AdminDashboardPage.jsx';
import HrDashboardPage from './pages/account/HrDashboardPage.jsx';
import RewardManagementPage from './pages/account/RewardManagementPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ModalProvider>
          <Routes>
            <Route element={<Layout />}>
              {/* Public recruitment website */}
              <Route path="/" element={<HomePage />} />
              <Route path="/about-us" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/industries" element={<IndustriesPage />} />
              <Route path="/industries/bfsi" element={<BfsiPage />} />
              <Route path="/industries/banking" element={<BankingPage />} />
              <Route path="/industries/insurance" element={<InsurancePage />} />
              <Route path="/hire-talent" element={<HireTalentPage />} />
              <Route path="/jobs" element={<JobsPage />} />
              <Route path="/jobs/:slug" element={<JobDetailPage />} />
              <Route path="/apply/:jobId" element={<ApplyPage />} />
              <Route path="/insights" element={<InsightsPage />} />
              <Route path="/faqs" element={<FaqsPage />} />
              <Route path="/contact-us" element={<ContactPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms-and-conditions" element={<TermsPage />} />

              {/* Phase 2 Authentication routes */}
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              {/* Protected Account & Portal Shells */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/dashboard"
                element={
                  <ProtectedRoute>
                    <CandidateDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/referrer/dashboard"
                element={
                  <ProtectedRoute>
                    <ReferrerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hr"
                element={
                  <ProtectedRoute allowedRoles={['hr_admin', 'super_admin']}>
                    <HrDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/rewards"
                element={
                  <ProtectedRoute allowedRoles={['reward_admin', 'super_admin', 'hr_admin']}>
                    <RewardManagementPage />
                  </ProtectedRoute>
                }
              />

              {/* Backwards-compatible redirects */}
              <Route path="/about" element={<Navigate to="/about-us" replace />} />
              <Route path="/employers" element={<Navigate to="/hire-talent" replace />} />
              <Route path="/contact" element={<Navigate to="/contact-us" replace />} />
              <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
              <Route path="/candidates" element={<Navigate to="/jobs" replace />} />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ModalProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
