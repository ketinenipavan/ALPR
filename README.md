# ALPR Vision — Automatic License Plate Recognition Console

A React 18 + TypeScript (`.tsx`) web application for role-based Automatic License Plate Recognition (ALPR), unified image/video/camera media detection, per-operator workspaces, centralized vehicle records, and management analytics.

## Tech Stack

- **Frontend**: React 18 + TypeScript (`strict: true`)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) with a custom Yellow & White theme
- **Routing**: React Router DOM v7
- **Data Visualization**: Recharts
- **HTTP Client**: Axios
- **Icons & Branding**: Lucide React + custom vector **ALPR Vision** logo & favicon (`public/favicon.svg`)

## Key Features

- **Unified Role-Based Login (`/login`)**: Single login page that automatically routes users to either the **Operator Portal** or the **Management Portal** based on their credentials, with field validation, password visibility toggle, autofill protection, `Remember me` support, and `ProtectedRoute` access control.
- **Isolated Operator Workspaces (`/operator/*`)**: Each operator logs into their own personal workspace scoped strictly to their account and assigned checkpoint lane (`GATE-01`–`GATE-04`):
  - **Dashboard**: Operator-specific detection metrics, confidence summary, and recent recognitions.
  - **Detection History**: Scoped detection logs with search, filters, detail view, and CSV export.
  - **Vehicle Records**: Scoped vehicle entries logged by that operator.
  - **Operator Settings**: Notification preferences, theme switcher, system summary, and logout.
- **Unified License Plate Detection & Vehicle Media (`/*/detection`)**: Single workspace combining:
  - **Image Upload** (`JPG`, `JPEG`, `PNG`) with drag-and-drop and preview.
  - **Video Upload** (`MP4`, `WEBM`, `MOV`, `AVI`) with frame capture and batch video detection results.
  - **Live Camera Capture** using the browser webcam stream.
  - Checkpoint lane selector, processing status badge, bounding-box/OCR output viewer, and manual/recognized vehicle entry form (`RecognizedVehicleForm`).
- **Management Portal (`/management/*`)**:
  - **Operational Dashboard**: Cross-checkpoint KPIs, daily detection trends, vehicle category distribution, recognition accuracy trends, and recent detections.
  - **Analytics & Reports**: Interactive Recharts dashboards with date filtering, granularity toggle (daily/weekly/monthly), CSV export, and printable report layout.
  - **Centralized Vehicle Records**: Full repository of entries across all operators with search, filtering, add/edit/delete, and CSV export.
  - **Management Settings**: Management profile & password change, Operator Account Management (create, edit, activate/deactivate, activity view, password reset), and System Settings (theme, notifications, and detection preferences).
- **Clean Start State**: Starts with zero pre-filled dummy detections, vehicle records, or notifications so dashboards reflect real operational activity as entries are logged.
- **Clean Yellow & White UI**: Flat, high-contrast enterprise layout with white surfaces, amber-yellow accents, crisp borders, and responsive sidebar/header navigation.
- **Backend Integration Ready**: Centralized Axios API layer (`src/services/api.ts`) ready to connect to a REST backend (`/api/auth/*`, `/api/detect`, `/api/detect-video`, `/api/history`, `/api/statistics`, `/api/vehicle-entries`, `/api/operators`, `/api/reports`, `/api/health`).

## Default Accounts (Local Mode)

| Role | Name | Operator ID | Username | Password | Assigned Lane |
| --- | --- | --- | --- | --- | --- |
| **Management** | Kavita Rao | `MGR-1001` | `Admin@alpr` | `Admin@123` | All Lanes |
| **Operator** | Roshan | `OP-3001` | `roshan@alpr` | `Operator@123` | `GATE-01` |
| **Operator** | Pavan | `OP-3002` | `pavan@alpr` | `Operator@123` | `GATE-02` |
| **Operator** | Ismail | `OP-3003` | `ismail@alpr` | `Operator@123` | `GATE-03` |
| **Operator** | Bhavani | `OP-3004` | `bhavani@alpr` | `Operator@123` | `GATE-04` |

## Project Structure

```text
src/
├── components/
│   ├── common/       # AlprLogo, DataTable, Modal, StatCard, StatusBadge, AlertBanner
│   ├── detection/    # ImageUploader, DetectionResult, RecognizedVehicleForm
│   ├── layout/       # AppShell, Sidebar, Navbar
│   └── operators/    # OperatorFormModal, OperatorActivityModal
├── context/          # AuthContext, AppContext
├── data/             # Checkpoint gates, vehicle types, and operator defaults
├── pages/
│   ├── auth/         # Unified Login page
│   ├── management/   # ManagementDashboard, Analytics, ManagementSettings
│   ├── operator/     # OperatorDashboard, OperatorSettings
│   └── shared/       # LicensePlateDetection, DetectionHistory, VehicleRecords
├── routes/           # AppRoutes, ProtectedRoute, routeConfig
├── services/         # api, authService, detectionService, operatorService
├── styles/           # Yellow & White theme tokens and global styles
├── types/            # TypeScript interfaces
└── utils/            # validators, formatters, imageValidation, csvExport, chartTheme
```

## Commands

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

## Environment Variables

Configure `.env` (see `.env.example`) when connecting to a backend API:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_API_TIMEOUT=15000
VITE_APP_ENV=development
```
