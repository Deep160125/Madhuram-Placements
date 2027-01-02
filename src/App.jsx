import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './context/AuthContext.tsx';
import { ModalProvider } from './context/ModalContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';

// Route-level code splitting for faster initial load across mobile & desktop
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const ServicesPage = lazy(() => import('./pages/ServicesPage.jsx'));
const IndustriesPage = lazy(() => import('./pages/IndustriesPage.jsx'));
const BfsiPage = lazy(() => import('./pages/BfsiPage.jsx'));
const BankingPage = lazy(() => import('./pages/BankingPage.jsx'));
const InsurancePage = lazy(() => import('./pages/InsurancePage.jsx'));
const HireTalentPage = lazy(() => import('./pages/HireTalentPage.jsx'));
const JobsPage = lazy(() => import('./pages/JobsPage.jsx'));
const JobDetailPage = lazy(() => import('./pages/JobDetailPage.jsx'));
const ApplyPage = lazy(() => import('./pages/ApplyPage.jsx'));
const InsightsPage = lazy(() => import('./pages/InsightsPage.jsx'));
const FaqsPage = lazy(() => import('./pages/FaqsPage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage.jsx'));
const TermsPage = lazy(() => import('./pages/TermsPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage.jsx'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage.jsx'));
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage.jsx'));
const ProfilePage = lazy(() => import('./pages/account/ProfilePage.jsx'));
const CandidateDashboardPage = lazy(() => import('./pages/account/CandidateDashboardPage.jsx'));
const ReferrerDashboardPage = lazy(() => import('./pages/account/ReferrerDashboardPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/account/AdminDashboardPage.jsx'));
const HrDashboardPage = lazy(() => import('./pages/account/HrDashboardPage.jsx'));
const RewardManagementPage = lazy(() => import('./pages/account/RewardManagementPage.jsx'));

function PageLoader() {
  return (
    <section className="section">
      <div className="container" style={{ textAlign: 'center', padding: '72px 0' }}>
        <Loader2 size={26} className="spin-icon" style={{ color: 'var(--orange)' }} />
      </div>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <ModalProvider>
            <Suspense fallback={<PageLoader />}>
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
                  <Route path="/sectors" element={<Navigate to="/industries" replace />} />
                  <Route path="/candidates" element={<Navigate to="/jobs" replace />} />
                  <Route path="/submit-job" element={<Navigate to="/hire-talent" replace />} />

                  {/* 404 */}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </ModalProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
