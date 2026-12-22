# ALPR Vision — Role-Based Automatic License Plate Recognition Console (React + TypeScript)

Enterprise-grade React 18 + TypeScript (`.tsx`) frontend application for role-based Automatic License Plate Recognition (ALPR) monitoring, media analysis (image and video), detection audit history, centralized vehicle record intake, and analytics reporting.

## Stack

- React 18 + TypeScript (`strict: true`)
- Vite
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router DOM v7
- Axios
- Recharts
- Lucide React

## Key Architecture & Features

- **Role-Based Authentication & Routing (`/login`)**: Unified single login page that routes Operator and Management credentials to their respective portals, with validation, visibility toggles, Remember Me persistence, and `ProtectedRoute` enforcement.
- **Operator Workspace (`/operator/*`)**: Dashboard, unified License Plate Detection & Vehicle Media (JPG/JPEG/PNG images, MP4/WEBM/MOV/AVI video upload + frame capture, and live camera capture), Detection History with CSV export, Centralized Vehicle Records intake, and scoped Operator Settings (notifications, theme selection, system summary, logout).
- **Management Workspace (`/management/*`)**: Full Operator workflows plus System Operational Overview, Recharts Analytics & Reports (with CSV export and printable report layout), Vehicle Records repository, Operator Account Management CRUD/activity/reset-password workflows, and System/Security configuration.
- **Unified Vehicle Records Intake (`RecognizedVehicleForm` + `VehicleRecords`)**: Shared database-ready vehicle registry accessible to both Operator and Management roles so recognized license plates and associated vehicle/driver/entry metadata are persisted in one place.
- **Backend Integration Ready**: Centralized Axios service configured for Python Flask or FastAPI endpoints (`/api/auth/*`, `/api/detect`, `/api/detect-video`, `/api/history`, `/api/statistics`, `/api/vehicle-entries`, `/api/operators`, `/api/reports`, `/api/health`).

## Commands

```bash
npm install
npm run dev
npm run typecheck
npm run build
```
