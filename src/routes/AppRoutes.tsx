import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { useAuth } from '../context/AuthContext';
import Login from '../pages/auth/Login';
import ManagementDashboard from '../pages/management/ManagementDashboard';
import Analytics from '../pages/management/Analytics';
import ManagementSettings from '../pages/management/ManagementSettings';
import OperatorDashboard from '../pages/operator/OperatorDashboard';
import OperatorSettings from '../pages/operator/OperatorSettings';
import DetectionHistory from '../pages/shared/DetectionHistory';
import LicensePlateDetection from '../pages/shared/LicensePlateDetection';
import UploadVehicleMedia from '../pages/shared/UploadVehicleMedia';
import VehicleRecords from '../pages/shared/VehicleRecords';
import ProtectedRoute from './ProtectedRoute';
import { ROLE_DEFAULT_ROUTES } from './routeConfig';

function RootRedirect() {
  const { session } = useAuth();
  if (!session.authenticated || !session.role) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={ROLE_DEFAULT_ROUTES[session.role] || '/operator/dashboard'} replace />;
}

function NotFoundView() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const fallback = session.role ? ROLE_DEFAULT_ROUTES[session.role] : '/login';

  return (
    <div className="surface-card mx-auto my-12 max-w-md p-6 text-center">
      <p
        className="font-mono text-xs font-semibold uppercase"
        style={{ color: 'var(--status-warn-text)' }}
      >
        404 · Page Not Found
      </p>
      <h3 className="mt-2 text-base font-semibold text-[var(--text-primary)]">
        Requested View Unavailable
      </h3>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        The requested URL does not match any active route in ALPR Vision.
      </p>
      <button
        type="button"
        onClick={() => navigate(fallback, { replace: true })}
        className="btn-primary mt-4 px-4 py-2 text-xs font-semibold"
      >
        Return to Dashboard
      </button>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RootRedirect />} />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        {/* Operator Routes */}
        <Route path="/operator" element={<Navigate to="/operator/dashboard" replace />} />
        <Route
          path="/operator/dashboard"
          element={
            <ProtectedRoute allowedRoles={['operator']}>
              <OperatorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operator/detection"
          element={
            <ProtectedRoute allowedRoles={['operator']}>
              <LicensePlateDetection />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operator/upload"
          element={
            <ProtectedRoute allowedRoles={['operator']}>
              <UploadVehicleMedia />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operator/history"
          element={
            <ProtectedRoute allowedRoles={['operator']}>
              <DetectionHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operator/vehicles"
          element={
            <ProtectedRoute allowedRoles={['operator']}>
              <VehicleRecords />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operator/settings"
          element={
            <ProtectedRoute allowedRoles={['operator']}>
              <OperatorSettings />
            </ProtectedRoute>
          }
        />

        {/* Management Routes */}
        <Route path="/management" element={<Navigate to="/management/dashboard" replace />} />
        <Route
          path="/management/dashboard"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <ManagementDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/management/detection"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <LicensePlateDetection />
            </ProtectedRoute>
          }
        />
        <Route
          path="/management/upload"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <UploadVehicleMedia />
            </ProtectedRoute>
          }
        />
        <Route
          path="/management/history"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <DetectionHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/management/analytics"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <Analytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/management/vehicles"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <VehicleRecords />
            </ProtectedRoute>
          }
        />
        <Route
          path="/management/settings"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <ManagementSettings />
            </ProtectedRoute>
          }
        />

        {/* Management-restricted shortcut protection */}
        <Route
          path="/analytics"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <Navigate to="/management/analytics" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vehicles"
          element={
            <ProtectedRoute allowedRoles={['management']}>
              <Navigate to="/management/vehicles" replace />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundView />} />
      </Route>
    </Routes>
  );
}
