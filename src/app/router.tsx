import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import { MarketingLayout } from "./layouts/MarketingLayout";
import { RouteError } from "./RouteError";
import { AuthLayout } from "@/features/auth/AuthLayout";

// Route-level code splitting: each page is its own chunk.
const named = <T extends Record<string, React.ComponentType>>(load: () => Promise<T>, name: keyof T) =>
  lazy(() => load().then((m) => ({ default: m[name] as React.ComponentType })));

// The signed-in app shell (services, mocks, data libraries) loads only when /app is opened.
const AppLayout = lazy(() => import("./layouts/AppLayout").then((m) => ({ default: m.AppLayout })));
const RequireAuth = lazy(() => import("./layouts/AppLayout").then((m) => ({ default: m.RequireAuth })));
const SessionExpiredModal = lazy(() => import("@/components/app/GlobalOverlays").then((m) => ({ default: m.SessionExpiredModal })));

/* Marketing site */
const HomePage = lazy(() => import("@/pages/marketing/HomePage"));
const FeaturesPage = lazy(() => import("@/pages/marketing/FeaturesPage"));
const HowItWorksPage = lazy(() => import("@/pages/marketing/HowItWorksPage"));
const LaunchCheckPage = lazy(() => import("@/pages/marketing/LaunchCheckPage"));
const FreeCheckPage = lazy(() => import("@/pages/marketing/FreeCheckPage"));
const ImportAndFixPage = lazy(() => import("@/pages/marketing/ImportAndFixPage"));
const PricingPage = lazy(() => import("@/pages/marketing/PricingPage"));
const BlogIndexPage = named(() => import("@/pages/marketing/BlogPages"), "BlogIndexPage");
const BlogPostPage = named(() => import("@/pages/marketing/BlogPages"), "BlogPostPage");
const AboutPage = lazy(() => import("@/pages/marketing/AboutPage"));
const ContactPage = lazy(() => import("@/pages/marketing/ContactPage"));
const FaqPage = lazy(() => import("@/pages/marketing/FaqPage"));
const StatusPage = lazy(() => import("@/pages/marketing/StatusPage"));
const StatusAdminPage = lazy(() => import("@/features/status/StatusAdminPage"));
const LegalPage = lazy(() => import("@/pages/marketing/LegalPage"));
const NotFoundPage = lazy(() => import("@/pages/marketing/NotFoundPage"));

/* Web app: auth (B1) */
const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const SignupPage = lazy(() => import("@/features/auth/SignupPage"));
const ForgotPasswordPage = lazy(() => import("@/features/auth/ForgotPasswordPage"));
const VerifyEmailPage = lazy(() => import("@/features/auth/VerifyEmailPage"));
const OnboardingPage = lazy(() => import("@/features/auth/OnboardingPage"));

/* Web app: shell screens (B1) */
const DashboardPage = lazy(() => import("@/features/dashboard/DashboardPage"));
const ProjectsPage = lazy(() => import("@/features/projects/ProjectsPage"));
const NewAppPage = lazy(() => import("@/features/new-app/NewAppPage"));
const TemplatesPage = lazy(() => import("@/features/templates/TemplatesPage"));
const BuilderPage = lazy(() => import("@/features/builder/BuilderPage"));
const ImportPage = lazy(() => import("@/features/import/ImportPage"));
const ChecksPage = lazy(() => import("@/features/launch-check/ChecksPage"));
const ReportPage = lazy(() => import("@/features/launch-check/ReportPage"));
const BillingPage = lazy(() => import("@/features/billing/BillingPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));
const HelpPage = lazy(() => import("@/features/help/HelpPage"));
const AppNotFoundPage = named(() => import("@/pages/app/AppNotFoundPage"), "AppNotFoundPage");

const authFallback = <div className="min-h-screen" aria-busy="true" />;

export const router = createBrowserRouter([
  {
    element: <MarketingLayout />,
    errorElement: <RouteError />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/features", element: <FeaturesPage /> },
      { path: "/how-it-works", element: <HowItWorksPage /> },
      { path: "/launch-check", element: <LaunchCheckPage /> },
      { path: "/free-check", element: <FreeCheckPage /> },
      { path: "/import-and-fix", element: <ImportAndFixPage /> },
      { path: "/pricing", element: <PricingPage /> },
      { path: "/blog", element: <BlogIndexPage /> },
      { path: "/blog/:slug", element: <BlogPostPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/contact", element: <ContactPage /> },
      { path: "/faq", element: <FaqPage /> },
      { path: "/status", element: <StatusPage /> },
      { path: "/legal/:doc", element: <LegalPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    path: "/app",
    errorElement: <RouteError />,
    children: [
      {
        element: (
          <Suspense fallback={authFallback}>
            <AuthLayout />
          </Suspense>
        ),
        children: [
          { path: "login", element: <LoginPage /> },
          { path: "signup", element: <SignupPage /> },
          { path: "forgot-password", element: <ForgotPasswordPage /> },
          { path: "verify-email", element: <VerifyEmailPage /> },
        ],
      },
      {
        path: "onboarding",
        element: (
          <Suspense fallback={authFallback}>
            <RequireAuth>
              <OnboardingPage />
            </RequireAuth>
          </Suspense>
        ),
      },
      {
        // Builder workspace (B2): full screen, no app sidebar.
        path: "projects/:id",
        element: (
          <Suspense fallback={authFallback}>
            <RequireAuth>
              <BuilderPage />
              <SessionExpiredModal />
            </RequireAuth>
          </Suspense>
        ),
      },
      {
        element: (
          <Suspense fallback={authFallback}>
            <AppLayout />
          </Suspense>
        ),
        children: [
          { index: true, element: <DashboardPage /> },
          { path: "projects", element: <ProjectsPage /> },
          { path: "new", element: <NewAppPage /> },
          { path: "templates", element: <TemplatesPage /> },
          { path: "projects/:id/check/:scanId", element: <ReportPage /> },
          { path: "import", element: <ImportPage /> },
          { path: "checks", element: <ChecksPage /> },
          { path: "billing", element: <BillingPage /> },
          { path: "billing/checkout", element: <BillingPage /> },
          { path: "settings", element: <SettingsPage /> },
          { path: "help", element: <HelpPage /> },
          { path: "status", element: <StatusAdminPage /> },
          { path: "*", element: <AppNotFoundPage /> },
        ],
      },
    ],
  },
]);

