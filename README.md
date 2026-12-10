# Sadhana v1.0.0

### Discipline. Accountability. Growth.

Rooted in timeless principles. Powered by modern technology.

## Live Application

https://sadhana-2frw.onrender.com

## Project Information

- Project: Design and Development of a Personalised Goal and Habit Tracking Progressive Web Application
- Student: Roshan Joshi
- Student ID: 2402361
- University: University of Wolverhampton
- Module: 6CS007 - Project and Professionalism
- Version: 1.0.0

## Overview

Sadhana is an offline-first Progressive Web Application designed to support personalised goal management, habit tracking, discipline, accountability and continuous personal development.

The application enables users to establish measurable goals, record achievements, evaluate progress and maintain productive routines across varying network conditions.

The foundational inspiration is ISKCON's Sadhana Chart. Sadhana is an independent software project and is not officially affiliated with ISKCON.

## Main Features

- Secure account registration and authentication
- Personalised goal management with CRUD operations
- Six standard goal packages
- Daily, weekly and monthly targets
- Completion, counter, duration and quantity tracking
- Weighted Discipline Score
- Interactive progress analytics
- Historical activity recording
- CSV progress reporting
- Focus timer and break sessions
- Recurring reminders and notification sounds
- Rule-based Sadhana Intelligence
- Offline IndexedDB storage
- Automatic synchronisation of queued changes
- Cross-device data access
- JSON data export
- Installable Progressive Web Application

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Visualisation | Recharts |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL |
| Offline Storage | IndexedDB, Dexie |
| PWA | Service Worker, Web App Manifest |
| Authentication | JWT, bcrypt |
| Hosting | Render |
| Cloud Database | Neon PostgreSQL |
| Version Control | Git and GitHub |

## System Architecture

The React frontend communicates with an Express REST API.

PostgreSQL provides persistent server-side storage. IndexedDB provides local data storage and a synchronisation queue for offline operations.

The service worker caches application resources, allowing the production application to load without an internet connection after initial preparation.

When connectivity returns, queued changes are submitted to the backend.

## Accessing the Application

Open the live application URL and register an account.

The hosted backend uses a free hosting instance and may require approximately one minute to wake up after inactivity.

No local installation is required when using the hosted application.

## Installing the PWA

### Windows

1. Open the live application in Chrome or Edge.
2. Select the browser's application installation option.
3. Confirm installation.
4. Launch Sadhana from the installed applications menu.

### iPhone

1. Open the application in Safari.
2. Select Share.
3. Select Add to Home Screen.
4. Enable Open as Web App where available.
5. Select Add.

### Android

1. Open the application in Chrome.
2. Open the browser menu.
3. Select Install app or Add to Home Screen.

Installation options depend on browser and operating system support.

## Local Development Requirements

- Node.js 24.21.0, used during development
- npm
- PostgreSQL 17, used during development
- Git
- VS Code or another source code editor

## Local Database Configuration

Create a PostgreSQL database named goalflow_db.

Using pgAdmin or psql, execute the following SQL migration files in order:

1. backend/database/migrations/001_initial_schema.sql
2. backend/database/migrations/002_seed_packages.sql

Execute both files against the goalflow_db database.

Create a dedicated database login with the necessary database connection, schema usage, table CRUD and sequence permissions.

Alternatively, use an appropriately configured PostgreSQL connection string through DATABASE_URL.

Production database credentials are deliberately excluded from the source code.

## Backend Installation

From the project root:

    cd backend
    npm ci
    Copy-Item .env.example .env

Configure the generated .env file with your own database credentials and a securely generated JWT secret.

Example configuration:

    PORT=5000
    NODE_ENV=development
    FRONTEND_URL=http://localhost:5173
    DB_HOST=127.0.0.1
    DB_PORT=5432
    DB_NAME=goalflow_db
    DB_USER=goalflow_app
    DB_PASSWORD=your_local_database_password
    JWT_SECRET=your_secure_random_secret
    JWT_EXPIRES_IN=7d

Start the backend:

    npm run dev

Backend health endpoint:

http://localhost:5000/api/health

Production build:

    npm run build
    npm start

## Frontend Installation

Open a separate terminal from the project root:

    cd frontend
    npm ci

Create a frontend .env file containing:

    VITE_API_URL=http://localhost:5000/api

Start the development server:

    npm run dev

Open:

http://localhost:5173

## Testing the Local PWA

Service worker registration is enabled in the production build.

To test offline functionality locally, stop the frontend development server and run:

    npm run build
    npm run preview -- --port 5173 --strictPort

Keep the backend running.

## Source Code Navigation

| Component | Location |
| --- | --- |
| Application routing | frontend/src/App.tsx |
| Authentication | frontend/src/auth/ |
| Dashboard | frontend/src/dashboard/ |
| Goal management | frontend/src/goals/ |
| Goal packages | frontend/src/packages/ |
| Activity tracking | frontend/src/activities/ |
| Progress analytics | frontend/src/progress/ |
| Focus timer | frontend/src/sessions/ |
| Reminders | frontend/src/reminders/ |
| Intelligence engine | frontend/src/intelligence/ |
| Account settings | frontend/src/settings/ |
| Offline database | frontend/src/offline/offlineDb.ts |
| Offline request handling | frontend/src/offline/offlineRequest.ts |
| Synchronisation engine | frontend/src/offline/offlineSync.ts |
| Offline scoring | frontend/src/offline/offlineSummary.ts |
| Service worker generation | frontend/vite.config.ts |
| PWA manifest | frontend/public/manifest.webmanifest |
| Backend API routes | backend/src/routes/ |
| Backend controllers | backend/src/controllers/ |
| Business logic | backend/src/services/ |
| Authentication middleware | backend/src/middleware/ |
| Database connection | backend/src/config/database.ts |
| Database migrations | backend/database/migrations/ |
| API testing scripts | backend/tests/ |

## Examiner Testing Guide

### Test 1: Authentication

Register an account, sign out and sign in again.

### Test 2: Goal Management

Create a personalised goal, edit its target and delete it.

### Test 3: Goal Packages

Open Packages, preview a standard package and adopt it.

Verify that the associated goals appear in My Goals.

### Test 4: Activity and Discipline Score

Record an achievement against a goal.

Verify that the dashboard and progress analytics reflect the recorded activity.

### Test 5: Offline Functionality

1. Sign in while connected to the internet.
2. Allow application resources and account data to load.
3. Disconnect the internet connection.
4. Create a goal or record an achievement.
5. Refresh the application.
6. Verify that the local changes remain available.
7. Open Settings and inspect pending changes.

### Test 6: Synchronisation

1. Restore internet connectivity.
2. Allow synchronisation to complete.
3. Check the pending changes count in Settings.
4. Use the manual synchronisation control if necessary.
5. Open the same account on another connected device.
6. Verify that the synchronised data is available.

### Test 7: Reminders

Create a reminder for an upcoming time.

Keep the application open and grant notification permissions where supported.

### Test 8: Intelligence and Focus

Review personalised insights and complete a focus session.

### Test 9: Data Export

Open Settings and export account data as JSON.

## API Testing

The repository includes the following API testing scripts:

- backend/tests/activity-api-test.cjs
- backend/tests/analytics-history-test.cjs

With a local test backend running, review the scripts and execute them individually from the backend directory:

    node tests/activity-api-test.cjs
    node tests/analytics-history-test.cjs

Use a dedicated test database or test accounts. These scripts may create test records.

The default npm test command is not configured as an automated test runner.

## Security

- Password hashing using bcrypt
- JWT-based authentication
- Protected API endpoints
- Parameterised database queries
- Input validation
- User-specific resource ownership checks
- API rate limiting
- HTTP security headers
- Environment-based secret management

## Known Limitations

- Initial registration, authentication and data preparation require connectivity.
- Offline availability depends on retained browser storage and a valid local session.
- Background reminders are subject to browser and operating system restrictions.
- Full multi-device conflict resolution is not implemented.
- Sadhana Intelligence uses explainable rules rather than a trained machine learning model.
- Browser storage may be cleared by users or operating systems.
- The hosted backend may experience cold-start delays.
- JSON export is supported, but automatic backup restoration is not implemented.

## Deployment

Frontend:
https://sadhana-2frw.onrender.com

Backend health:
https://sadhana-api-svxs.onrender.com/api/health

GitHub:
https://github.com/roshanjoshi2000/GoalFlow

The GitHub repository is private and requires authorised access.

## Naming Convention

The application was originally developed under the name GoalFlow and subsequently rebranded to Sadhana.

Some internal identifiers, database names and repository names retain GoalFlow for compatibility.

## Acknowledgements

University of Wolverhampton

Project Supervisor: Dr Liam Naughton

Project Reader: Pooja Kaur

Foundational Inspiration: ISKCON's Sadhana Chart

---

Sadhana v1.0.0
University Project Submission - December 2026
