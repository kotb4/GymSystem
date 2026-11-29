import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { lazy, Suspense, type ReactNode } from "react";
import { ShieldOff } from "lucide-react";
import type { Permission } from "@/core/permissions";
import { useAuth } from "@/contexts/auth-context";
import { AppLayout } from "@/components/layout/app-layout";
import { EmptyState } from "@/components/ui/empty-state";
import { useT } from "@/i18n";
import { useLicense } from "@/contexts/license-context";
const LicensePage = lazy(() => import("@/pages/license-page").then((m) => ({ default: m.LicensePage })));
const LoginPage = lazy(() => import("@/pages/login-page").then((m) => ({ default: m.LoginPage })));
const SetupPage = lazy(() => import("@/pages/setup-page").then((m) => ({ default: m.SetupPage })));
const DashboardPage = lazy(() => import("@/pages/dashboard-page").then((m) => ({ default: m.DashboardPage })));
const ReceptionPage = lazy(() => import("@/pages/reception-page").then((m) => ({ default: m.ReceptionPage })));
const MemberPortalPage = lazy(() => import("@/pages/member-portal-page").then((m) => ({ default: m.MemberPortalPage })));

const MembersPage = lazy(() => import("@/pages/members-page").then((m) => ({ default: m.MembersPage })));
const MemberProfilePage = lazy(() => import("@/pages/member-profile-page").then((m) => ({ default: m.MemberProfilePage })));
const SubscriptionsPage = lazy(() => import("@/pages/subscriptions-page").then((m) => ({ default: m.SubscriptionsPage })));
const CardsPage = lazy(() => import("@/pages/cards-page").then((m) => ({ default: m.CardsPage })));
const StaffPage = lazy(() => import("@/pages/staff-page").then((m) => ({ default: m.StaffPage })));
const AuditPage = lazy(() => import("@/pages/audit-page").then((m) => ({ default: m.AuditPage })));
const SettingsPage = lazy(() => import("@/pages/settings-page").then((m) => ({ default: m.SettingsPage })));
const PaymentsPage = lazy(() => import("@/pages/payments-page").then((m) => ({ default: m.PaymentsPage })));
const ExpensesPage = lazy(() => import("@/pages/expenses-page").then((m) => ({ default: m.ExpensesPage })));
const ReportsPage = lazy(() => import("@/pages/reports-page").then((m) => ({ default: m.ReportsPage })));
const StorePage = lazy(() => import("@/pages/store-page").then((m) => ({ default: m.StorePage })));
const ClassesPage = lazy(() => import("@/pages/classes-page").then((m) => ({ default: m.ClassesPage })));
const TrainersPage = lazy(() => import("@/pages/trainers-page").then((m) => ({ default: m.TrainersPage })));
const EmployeesPage = lazy(() => import("@/pages/employees-page").then((m) => ({ default: m.EmployeesPage })));
const EmployeeCheckInPage = lazy(() => import("@/pages/employee-checkin-page").then((m) => ({ default: m.EmployeeCheckInPage })));
const CrmPage = lazy(() => import("@/pages/crm-page").then((m) => ({ default: m.CrmPage })));
const LoyaltyPage = lazy(() => import("@/pages/loyalty-page").then((m) => ({ default: m.LoyaltyPage })));
const ReferralsPage = lazy(() => import("@/pages/referrals-page").then((m) => ({ default: m.ReferralsPage })));
const MessagesPage = lazy(() => import("@/pages/messages-page").then((m) => ({ default: m.MessagesPage })));
const TreasuryPage = lazy(() => import("@/pages/treasury").then((m) => ({ default: m.TreasuryPage })));
const DeveloperPage = lazy(() => import("@/pages/developer-page").then((m) => ({ default: m.DeveloperPage })));
const QuickSessionsPage = lazy(() => import("@/pages/quick-sessions-page").then((m) => ({ default: m.QuickSessionsPage })));
const DebtsPage = lazy(() => import("@/pages/debts-page").then((m) => ({ default: m.DebtsPage })));
const PurchasesPage = lazy(() => import("@/pages/purchases-page").then((m) => ({ default: m.PurchasesPage })));
const PrivateTrainingPage = lazy(() => import("@/pages/private-training-page").then((m) => ({ default: m.PrivateTrainingPage })));

function PageLoadingFallback() {
  return (
    <div className="grid min-h-[350px] place-items-center">
      <span aria-hidden className="size-6 animate-spin rounded-full border-2 border-line-strong border-t-neon" />
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, booting } = useAuth();
  const location = useLocation();
  if (booting) {
    return (
      <div className="grid min-h-dvh place-items-center bg-base">
        <span aria-hidden className="size-6 animate-spin rounded-full border-2 border-line-strong border-t-neon" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

function ForbiddenView() {
  const t = useT();
  return (
    <EmptyState
      icon={<ShieldOff />}
      title={t("errors.forbidden")}
      description={t("common.noPermission")}
    />
  );
}

function RequirePermission({
  permission,
  permissions,
  featureFlag,
  children,
}: {
  permission?: Permission;
  permissions?: Permission[];
  featureFlag?: string;
  children: ReactNode;
}) {
  const { hasPermission, isFeatureEnabled } = useAuth();
  if (featureFlag && !isFeatureEnabled(featureFlag)) {
    return <ForbiddenView />;
  }
  if (permissions) {
    if (!permissions.some((p) => hasPermission(p))) return <ForbiddenView />;
  } else if (permission && !hasPermission(permission)) {
    return <ForbiddenView />;
  }
  return <>{children}</>;
}

export function AppRoutes() {
  const { user, booting, needsSetup } = useAuth();
  const license = useLicense();
  if (booting) return null;
  // ADR-019 / ADR-022: when the license needs activation or is hard-locked
  // (expired / tampered / invalid), block the app and show the license screen.
  // expired = TOTAL lockdown → the activation surface is the ONLY reachable
  // screen; login/setup are not rendered (activate/deactivate are plain,
  // unauthenticated functions so activation still works).
  const isDev = user?.isDeveloper === true;
  const licenseBlocked =
    license.status != null && (license.status.needsActivation || license.status.readOnly);
  if (licenseBlocked && license.status && !isDev) {
    return (
      <Routes>
        <Route path="*" element={<Suspense fallback={<PageLoadingFallback />}><LicensePage /></Suspense>} />
      </Routes>
    );
  }
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : needsSetup ? <Navigate to="/setup" replace /> : <LoginPage />} />
      <Route path="/setup" element={<SetupPage />} />
      <Route path="/portal" element={<MemberPortalPage />} />
      <Route path="/member-portal" element={<MemberPortalPage />} />
      <Route path="/profile" element={<MemberPortalPage />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route
          path="members"
          element={
            <RequirePermission permission="members.view" featureFlag="featureMembersEnabled">
              <MembersPage />
            </RequirePermission>
          }
        />
        <Route path="members/new" element={<Navigate to="/members?add=1" replace />} />
        <Route
          path="members/:memberId"
          element={
            <RequirePermission permission="members.view" featureFlag="featureMembersEnabled">
              <MemberProfilePage />
            </RequirePermission>
          }
        />
        <Route
          path="attendance"
          element={
            <RequirePermission permission="reception.view" featureFlag="featureAttendanceEnabled">
              <ReceptionPage />
            </RequirePermission>
          }
        />
        <Route
          path="quick-sessions"
          element={
            <RequirePermission permission="quick_sessions.view" featureFlag="featureAttendanceEnabled">
              <QuickSessionsPage />
            </RequirePermission>
          }
        />
        <Route
          path="debts"
          element={
            <RequirePermission permission="debts.view" featureFlag="featureTreasuryEnabled">
              <DebtsPage />
            </RequirePermission>
          }
        />
        <Route
          path="purchases"
          element={
            <RequirePermission permission="purchases.view" featureFlag="featurePosEnabled">
              <PurchasesPage />
            </RequirePermission>
          }
        />
        <Route
          path="private-training"
          element={
            <RequirePermission permission="private_training.view" featureFlag="featureClassesEnabled">
              <PrivateTrainingPage />
            </RequirePermission>
          }
        />
        <Route
          path="subscriptions"
          element={
            <RequirePermission permission="subscriptions.view" featureFlag="featureSubscriptionsEnabled">
              <SubscriptionsPage />
            </RequirePermission>
          }
        />
        <Route
          path="doc-search"
          element={<Navigate to="/" replace />}
        />
        <Route
          path="payments"
          element={
            <RequirePermission permission="payments.view" featureFlag="featureTreasuryEnabled">
              <PaymentsPage />
            </RequirePermission>
          }
        />
        <Route
          path="expenses"
          element={
            <RequirePermission permission="expenses.view" featureFlag="featureExpensesEnabled">
              <ExpensesPage />
            </RequirePermission>
          }
        />
        <Route
          path="reports"
          element={
            <RequirePermission permission="reports.view" featureFlag="featureReportsEnabled">
              <ReportsPage />
            </RequirePermission>
          }
        />
        <Route
          path="store"
          element={
            <RequirePermission permission="store.view" featureFlag="featurePosEnabled">
              <StorePage />
            </RequirePermission>
          }
        />
        <Route
          path="trainers"
          element={
            <RequirePermission permission="trainers.view" featureFlag="featureClassesEnabled">
              <TrainersPage />
            </RequirePermission>
          }
        />
        <Route
          path="classes"
          element={
            <RequirePermission permissions={["classes.view", "trainers.view"]} featureFlag="featureClassesEnabled">
              <ClassesPage />
            </RequirePermission>
          }
        />
        <Route
          path="employees"
          element={
            <RequirePermission permissions={["employees.view", "hr.view"]} featureFlag="featureEmployeesEnabled">
              <EmployeesPage />
            </RequirePermission>
          }
        />
        <Route
          path="employee-checkin"
          element={
            <RequirePermission permission="hr.employee_checkin" featureFlag="featureHrCheckinEnabled">
              <EmployeeCheckInPage />
            </RequirePermission>
          }
        />
        <Route
          path="crm"
          element={
            <RequirePermission permissions={["leads.view", "trials.view"]} featureFlag="featureCrmEnabled">
              <CrmPage />
            </RequirePermission>
          }
        />
        <Route
          path="cards"
          element={
            <RequirePermission permission="cards.view" featureFlag="featureCardsEnabled">
              <CardsPage />
            </RequirePermission>
          }
        />
        <Route
          path="staff"
          element={
            <RequirePermission permission="users.view">
              <StaffPage />
            </RequirePermission>
          }
        />
        <Route
          path="loyalty"
          element={
            <RequirePermission permissions={["loyalty.view", "loyalty.manage"]} featureFlag="featureLoyaltyEnabled">
              <LoyaltyPage />
            </RequirePermission>
          }
        />
        <Route
          path="referrals"
          element={
            <RequirePermission permission="referrals.view" featureFlag="featureReferralsEnabled">
              <ReferralsPage />
            </RequirePermission>
          }
        />
        <Route
          path="messages"
          element={
            <RequirePermission permission="messages.view" featureFlag="featureWhatsappEnabled">
              <MessagesPage />
            </RequirePermission>
          }
        />
        <Route
          path="audit"
          element={
            <RequirePermission permission="audit.view">
              <AuditPage />
            </RequirePermission>
          }
        />
        <Route
          path="settings"
          element={
            <RequirePermission permission="settings.view">
              <SettingsPage />
            </RequirePermission>
          }
        />
        <Route
          path="treasury"
          element={
            <RequirePermission permission="payments.view" featureFlag="featureTreasuryEnabled">
              <TreasuryPage />
            </RequirePermission>
          }
        />
        <Route
          path="developer"
          element={
            user?.isDeveloper ? <DeveloperPage /> : <Navigate to="/" replace />
          }
        />
        <Route path="trainer-attendance" element={<Navigate to="/classes?tab=trainers" replace />} />
        {/* Navigation Aliases for Natural Access */}
        <Route path="reception" element={<Navigate to="/attendance" replace />} />
        <Route path="pos" element={<Navigate to="/store" replace />} />
        <Route path="cash" element={<Navigate to="/treasury" replace />} />
        <Route path="hr" element={<Navigate to="/employees" replace />} />
        <Route path="leads" element={<Navigate to="/crm" replace />} />
        <Route path="trials" element={<Navigate to="/crm" replace />} />
        <Route path="whatsapp" element={<Navigate to="/messages" replace />} />
        <Route path="users" element={<Navigate to="/staff" replace />} />
        <Route path="permissions" element={<Navigate to="/staff" replace />} />
        <Route path="backups" element={<Navigate to="/settings" replace />} />
        <Route path="backup" element={<Navigate to="/settings" replace />} />
       </Route>
       <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
