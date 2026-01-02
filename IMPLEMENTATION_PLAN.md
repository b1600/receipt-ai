# Implementation Plan

<brainstorming>
## Approach Analysis

**Project Structure**: Separate frontend (React PWA) and backend (Node.js/Express) with PostgreSQL database. This allows for independent scaling and deployment.

**Implementation Order**:
1. **Foundation**: Project structure, database schema, core configurations
2. **Backend Core**: Express setup, middleware, database connection
3. **Authentication**: Google OAuth flow, JWT tokens, protected routes
4. **Storage & AI**: AWS S3 integration, OpenAI service
5. **API Layer**: All REST endpoints for receipts, categories, users
6. **Frontend Core**: React setup, routing, design system, core components
7. **Features**: Upload → Extract → Verify → Manage → Export
8. **Enhancements**: Dashboard, Stripe, PWA, cleanup jobs
9. **Testing**: Unit, integration, E2E tests

**Key Considerations**:
- Start with backend API to enable frontend development
- Implement authentication early for protected routes
- Use async/queue pattern for OpenAI extraction (can be slow)
- PWA features can be added incrementally
- Stripe integration can be added after core features work
- Cleanup job should be a separate service/cron

**Dependencies**:
- Database must exist before API routes
- Auth must exist before protected routes
- S3/OpenAI services needed before upload/extraction
- Core components before feature pages
</brainstorming>

## 1. Project Setup & Configuration

- [x] Step 1: Initialize project structure and root configuration
  - **Task**: Create monorepo structure with frontend/backend folders, root package.json, .gitignore, README.md, and environment variable templates
  - **Files**:
    - `package.json`: Root workspace configuration
    - `.gitignore`: Node modules, env files, build outputs
    - `README.md`: Project overview and setup instructions
    - `.env.example`: Template for environment variables
    - `frontend/`: Create directory
    - `backend/`: Create directory
    - `database/`: Create directory
  - **Step Dependencies**: None
  - **User Instructions**: None

- [ ] Step 2: Setup backend project structure
  - **Task**: Initialize Node.js/Express backend with TypeScript, install core dependencies (express, cors, dotenv, pg, jsonwebtoken, bcrypt), create folder structure (routes, models, services, middleware, config)
  - **Files**:
    - `backend/package.json`: Dependencies and scripts
    - `backend/tsconfig.json`: TypeScript configuration
    - `backend/src/index.ts`: Express app entry point
    - `backend/src/config/database.ts`: PostgreSQL connection config
    - `backend/src/config/env.ts`: Environment variable validation
    - `backend/.env.example`: Backend env template
  - **Step Dependencies**: Step 1
  - **User Instructions**: Run `npm install` in backend directory. Set up PostgreSQL database and add connection string to .env

- [ ] Step 3: Setup frontend React project
  - **Task**: Initialize React app with Vite, TypeScript, install dependencies (react-router-dom, axios, react-query), create folder structure (components, pages, hooks, services, utils, styles)
  - **Files**:
    - `frontend/package.json`: Dependencies and scripts
    - `frontend/tsconfig.json`: TypeScript configuration
    - `frontend/vite.config.ts`: Vite configuration
    - `frontend/index.html`: HTML entry point
    - `frontend/src/main.tsx`: React app entry point
    - `frontend/src/App.tsx`: Root component with routing setup
    - `frontend/.env.example`: Frontend env template
  - **Step Dependencies**: Step 1
  - **User Instructions**: Run `npm install` in frontend directory. Add API base URL to .env

## 2. Database Schema & Migrations

- [ ] Step 4: Create database migration system
  - **Task**: Set up database migration tool (node-pg-migrate or custom), create migrations folder structure, add migration scripts to package.json
  - **Files**:
    - `backend/src/config/migrations.ts`: Migration runner
    - `database/migrations/001_initial_schema.sql`: Initial schema migration
    - `backend/package.json`: Add migration scripts
  - **Step Dependencies**: Step 2
  - **User Instructions**: Run initial migration: `npm run migrate:up` in backend directory

- [ ] Step 5: Create users table migration
  - **Task**: Create users table with id (UUID), google_id, email, name, subscription_tier, stripe_customer_id, timestamps. Add indexes on google_id and email
  - **Files**:
    - `database/migrations/002_create_users.sql`: Users table schema
  - **Step Dependencies**: Step 4
  - **User Instructions**: Run migration

- [ ] Step 6: Create categories table migration
  - **Task**: Create categories table with id (UUID), user_id (FK), name, color, timestamps. Add unique constraint on (user_id, name) and index on user_id
  - **Files**:
    - `database/migrations/003_create_categories.sql`: Categories table schema
  - **Step Dependencies**: Step 4
  - **User Instructions**: Run migration

- [ ] Step 7: Create receipts table migration
  - **Task**: Create receipts table with all fields from spec (id, user_id, s3_key, total_amount, date, merchant, category_id, tax_amount, line_items JSONB, tags array, is_verified, extraction_confidence, timestamps, expires_at). Add indexes on user_id, date, merchant, category_id, is_verified, expires_at
  - **Files**:
    - `database/migrations/004_create_receipts.sql`: Receipts table schema
  - **Step Dependencies**: Step 4, Step 5, Step 6
  - **User Instructions**: Run migration

## 3. Backend Core Infrastructure

- [ ] Step 8: Implement database connection and query utilities
  - **Task**: Create PostgreSQL connection pool, query helper functions, transaction support, error handling
  - **Files**:
    - `backend/src/config/database.ts`: Connection pool setup
    - `backend/src/utils/db.ts`: Query helpers and utilities
  - **Step Dependencies**: Step 2, Step 4
  - **User Instructions**: Ensure PostgreSQL is running and connection string is correct

- [ ] Step 9: Create Express app with middleware
  - **Task**: Setup Express app with CORS, body parser (JSON, multipart), error handling middleware, request logging, health check endpoint
  - **Files**:
    - `backend/src/index.ts`: Express app setup
    - `backend/src/middleware/errorHandler.ts`: Global error handler
    - `backend/src/middleware/logger.ts`: Request logging
    - `backend/src/routes/health.ts`: Health check route
  - **Step Dependencies**: Step 8
  - **User Instructions**: Test health endpoint: `curl http://localhost:3000/api/health`

- [ ] Step 10: Implement environment configuration
  - **Task**: Create env validation schema, load and validate all required environment variables (DB, JWT secret, AWS keys, OpenAI key, Stripe keys, Google OAuth)
  - **Files**:
    - `backend/src/config/env.ts`: Env validation and loading
    - `backend/.env.example`: Complete env template with all variables
  - **Step Dependencies**: Step 2
  - **User Instructions**: Copy .env.example to .env and fill in all values

## 4. Authentication System

- [ ] Step 11: Implement Google OAuth backend
  - **Task**: Create Google OAuth verification endpoint, JWT token generation, user creation/update logic on first login
  - **Files**:
    - `backend/src/routes/auth.ts`: Auth routes (POST /api/auth/google)
    - `backend/src/services/authService.ts`: OAuth verification and JWT generation
    - `backend/src/models/userModel.ts`: User database operations
    - `backend/src/utils/jwt.ts`: JWT token generation and validation
  - **Step Dependencies**: Step 9, Step 5
  - **User Instructions**: Set up Google OAuth credentials in Google Cloud Console, add client ID and secret to .env

- [ ] Step 12: Create authentication middleware
  - **Task**: Implement JWT verification middleware, extract user from token, handle expired/invalid tokens, add user to request object
  - **Files**:
    - `backend/src/middleware/auth.ts`: JWT verification middleware
    - `backend/src/types/express.d.ts`: Extend Express Request type with user
  - **Step Dependencies**: Step 11
  - **User Instructions**: None

- [ ] Step 13: Implement subscription tier middleware
  - **Task**: Create middleware to check user subscription tier, enforce free tier limits (10 receipts/month), add to protected routes
  - **Files**:
    - `backend/src/middleware/subscription.ts`: Subscription check middleware
    - `backend/src/services/subscriptionService.ts`: Tier limit checking logic
  - **Step Dependencies**: Step 12
  - **User Instructions**: None

## 5. AWS S3 Integration

- [ ] Step 14: Setup AWS S3 service
  - **Task**: Configure AWS SDK, create S3 client, implement upload function with presigned URLs, generate unique file keys (users/{userId}/receipts/{timestamp}-{filename})
  - **Files**:
    - `backend/src/services/s3Service.ts`: S3 upload/download/delete operations
    - `backend/src/config/aws.ts`: AWS SDK configuration
  - **Step Dependencies**: Step 9
  - **User Instructions**: Create AWS S3 bucket, configure IAM user with S3 permissions, add access keys to .env

- [ ] Step 15: Implement file validation and upload endpoint
  - **Task**: Create upload route with multipart handling, validate file type (PDF, JPG, PNG, WEBP), check file size (10MB per file, 50MB batch), return S3 key
  - **Files**:
    - `backend/src/routes/upload.ts`: File upload endpoint (POST /api/upload)
    - `backend/src/middleware/upload.ts`: File validation middleware
    - `backend/src/utils/fileValidation.ts`: File type and size validation
  - **Step Dependencies**: Step 12, Step 14
  - **User Instructions**: Test upload endpoint with Postman or curl

## 6. OpenAI Integration

- [ ] Step 16: Implement OpenAI GPT-4 Vision service
  - **Task**: Create OpenAI client, implement extraction function that downloads from S3, converts to base64, calls GPT-4 Vision API with structured prompt, parses JSON response, calculates confidence scores
  - **Files**:
    - `backend/src/services/openaiService.ts`: OpenAI extraction logic
    - `backend/src/prompts/extractionPrompt.ts`: Structured prompt template
    - `backend/src/utils/imageProcessing.ts`: Base64 encoding utilities
  - **Step Dependencies**: Step 14
  - **User Instructions**: Add OpenAI API key to .env. Ensure GPT-4 Vision access is enabled

- [ ] Step 17: Create extraction endpoint and queue system
  - **Task**: Create POST /api/extract endpoint that accepts S3 key, queues extraction job (or processes async), returns extraction result with error handling for API failures/timeouts
  - **Files**:
    - `backend/src/routes/extract.ts`: Extraction endpoint
    - `backend/src/services/extractionQueue.ts`: Simple queue or async processing
  - **Step Dependencies**: Step 12, Step 16
  - **User Instructions**: Test extraction with a sample receipt image

## 7. Database Models & Services

- [ ] Step 18: Implement receipt model and service
  - **Task**: Create receipt database operations (create, getById, getByUserId with filters, update, delete), include pagination, search, filtering logic
  - **Files**:
    - `backend/src/models/receiptModel.ts`: Receipt database queries
    - `backend/src/services/receiptService.ts`: Receipt business logic
  - **Step Dependencies**: Step 7, Step 8
  - **User Instructions**: None

- [ ] Step 19: Implement category model and service
  - **Task**: Create category database operations (create, getByUserId, update, delete), enforce uniqueness per user
  - **Files**:
    - `backend/src/models/categoryModel.ts`: Category database queries
    - `backend/src/services/categoryService.ts`: Category business logic
  - **Step Dependencies**: Step 6, Step 8
  - **User Instructions**: None

- [ ] Step 20: Implement user statistics service
  - **Task**: Create service to calculate dashboard stats (total receipts, total spent, receipts this month, category breakdown)
  - **Files**:
    - `backend/src/services/statsService.ts`: Statistics calculation
  - **Step Dependencies**: Step 18
  - **User Instructions**: None

## 8. API Routes

- [ ] Step 21: Create receipt API routes
  - **Task**: Implement REST endpoints: GET /api/receipts (list with filters), GET /api/receipts/:id, POST /api/receipts (create), PUT /api/receipts/:id (update), DELETE /api/receipts/:id. Include auth middleware, ownership verification
  - **Files**:
    - `backend/src/routes/receipts.ts`: Receipt CRUD endpoints
  - **Step Dependencies**: Step 12, Step 18
  - **User Instructions**: Test all endpoints with authenticated requests

- [ ] Step 22: Create category API routes
  - **Task**: Implement REST endpoints: GET /api/categories, POST /api/categories, PUT /api/categories/:id, DELETE /api/categories/:id. Include auth middleware
  - **Files**:
    - `backend/src/routes/categories.ts`: Category CRUD endpoints
  - **Step Dependencies**: Step 12, Step 19
  - **User Instructions**: Test category endpoints

- [ ] Step 23: Create dashboard and export routes
  - **Task**: Implement GET /api/dashboard/stats (user statistics), GET /api/export/csv (export receipts to CSV with filters). Include auth middleware
  - **Files**:
    - `backend/src/routes/dashboard.ts`: Dashboard stats endpoint
    - `backend/src/routes/export.ts`: CSV export endpoint
    - `backend/src/utils/csvExport.ts`: CSV formatting utility
  - **Step Dependencies**: Step 12, Step 20, Step 18
  - **User Instructions**: Test export endpoint and verify CSV format

## 9. Frontend Core Setup

- [ ] Step 24: Setup React routing and layout
  - **Task**: Configure React Router, create layout component with navigation, protected route wrapper, 404 page
  - **Files**:
    - `frontend/src/App.tsx`: Router configuration
    - `frontend/src/components/Layout.tsx`: Main layout with nav
    - `frontend/src/components/ProtectedRoute.tsx`: Auth guard component
    - `frontend/src/pages/NotFound.tsx`: 404 page
  - **Step Dependencies**: Step 3
  - **User Instructions**: None

- [ ] Step 25: Create API client and React Query setup
  - **Task**: Setup axios instance with base URL and interceptors, configure React Query with default options, create API service functions for all endpoints
  - **Files**:
    - `frontend/src/services/api.ts`: Axios instance and interceptors
    - `frontend/src/services/receiptApi.ts`: Receipt API calls
    - `frontend/src/services/categoryApi.ts`: Category API calls
    - `frontend/src/services/authApi.ts`: Auth API calls
    - `frontend/src/services/dashboardApi.ts`: Dashboard API calls
    - `frontend/src/services/exportApi.ts`: Export API calls
    - `frontend/src/App.tsx`: React Query provider setup
  - **Step Dependencies**: Step 24
  - **User Instructions**: Add API base URL to .env

- [ ] Step 26: Implement authentication context and Google OAuth
  - **Task**: Create auth context with user state, implement Google OAuth login using @react-oauth/google, handle token storage, logout functionality
  - **Files**:
    - `frontend/src/contexts/AuthContext.tsx`: Auth context provider
    - `frontend/src/components/GoogleLogin.tsx`: Google OAuth button
    - `frontend/src/hooks/useAuth.ts`: Auth hook
  - **Step Dependencies**: Step 25
  - **User Instructions**: Add Google OAuth client ID to .env

## 10. Design System & Core Components

- [ ] Step 27: Setup global styles and design tokens
  - **Task**: Create CSS variables for colors, typography, spacing, create global stylesheet with Inter font, reset styles, utility classes
  - **Files**:
    - `frontend/src/styles/variables.css`: Design tokens (colors, typography, spacing)
    - `frontend/src/styles/global.css`: Global styles and resets
    - `frontend/src/styles/utilities.css`: Utility classes
    - `frontend/index.html`: Add Inter font link
  - **Step Dependencies**: Step 3
  - **User Instructions**: None

- [ ] Step 28: Create core UI components
  - **Task**: Build reusable components: Button (variants, loading), Input (text, number, date, select), Card, Modal, LoadingSpinner, ErrorMessage
  - **Files**:
    - `frontend/src/components/ui/Button.tsx`: Button component
    - `frontend/src/components/ui/Input.tsx`: Input components
    - `frontend/src/components/ui/Card.tsx`: Card component
    - `frontend/src/components/ui/Modal.tsx`: Modal component
    - `frontend/src/components/ui/LoadingSpinner.tsx`: Loading indicator
    - `frontend/src/components/ui/ErrorMessage.tsx`: Error display
  - **Step Dependencies**: Step 27
  - **User Instructions**: None

## 11. Upload Feature

- [ ] Step 29: Create file upload component
  - **Task**: Build drag-drop upload zone with file preview thumbnails, progress indicators, batch upload support, file validation (type, size), error handling
  - **Files**:
    - `frontend/src/components/UploadZone.tsx`: Upload component with drag-drop
    - `frontend/src/hooks/useFileUpload.ts`: Upload logic hook
    - `frontend/src/utils/fileValidation.ts`: Client-side file validation
  - **Step Dependencies**: Step 25, Step 28
  - **User Instructions**: Test upload with various file types and sizes

- [ ] Step 30: Create upload page with extraction flow
  - **Task**: Build upload page that handles file upload, triggers extraction API, shows loading state, displays extraction results, handles errors
  - **Files**:
    - `frontend/src/pages/Upload.tsx`: Upload page
    - `frontend/src/hooks/useExtraction.ts`: Extraction logic hook
  - **Step Dependencies**: Step 29
  - **User Instructions**: Test full upload and extraction flow

## 12. Verification Feature

- [ ] Step 31: Create verification form component
  - **Task**: Build form with editable fields (amount, date, merchant, tax, line items), category selector, tags input, validation, submit handler
  - **Files**:
    - `frontend/src/components/VerificationForm.tsx`: Verification form
    - `frontend/src/hooks/useVerification.ts`: Form logic hook
    - `frontend/src/utils/validation.ts`: Form validation rules
  - **Step Dependencies**: Step 28, Step 25
  - **User Instructions**: Test form validation and submission

- [ ] Step 32: Integrate verification into upload flow
  - **Task**: Connect verification form to upload page, show modal/form after extraction, require verification before saving, handle save to backend
  - **Files**:
    - `frontend/src/pages/Upload.tsx`: Add verification modal integration
  - **Step Dependencies**: Step 30, Step 31
  - **User Instructions**: Test complete flow: upload → extract → verify → save

## 13. Receipt Management

- [ ] Step 33: Create receipt list page
  - **Task**: Build receipt list with cards showing preview, merchant, amount, date, category, verified status. Include pagination, loading states
  - **Files**:
    - `frontend/src/pages/Receipts.tsx`: Receipt list page
    - `frontend/src/components/ReceiptCard.tsx`: Receipt card component
    - `frontend/src/hooks/useReceipts.ts`: Receipt list hook with React Query
  - **Step Dependencies**: Step 25, Step 28
  - **User Instructions**: Test receipt list display and pagination

- [ ] Step 34: Create receipt detail page
  - **Task**: Build detail page showing full receipt info, image preview, edit/delete actions, navigation back to list
  - **Files**:
    - `frontend/src/pages/ReceiptDetail.tsx`: Receipt detail page
    - `frontend/src/hooks/useReceipt.ts`: Single receipt hook
  - **Step Dependencies**: Step 33
  - **User Instructions**: Test detail view and edit/delete actions

- [ ] Step 35: Implement receipt edit functionality
  - **Task**: Create edit form (reuse verification form), update receipt API call, optimistic updates, error handling
  - **Files**:
    - `frontend/src/components/EditReceiptForm.tsx`: Edit form component
    - `frontend/src/pages/ReceiptDetail.tsx`: Add edit functionality
  - **Step Dependencies**: Step 34, Step 31
  - **User Instructions**: Test editing receipts

## 14. Search & Filtering

- [ ] Step 36: Create filter and search components
  - **Task**: Build filter bar with date range picker, merchant search, amount range, category dropdown, verified status toggle, sort options
  - **Files**:
    - `frontend/src/components/FilterBar.tsx`: Filter component
    - `frontend/src/hooks/useFilters.ts`: Filter state management
  - **Step Dependencies**: Step 28
  - **User Instructions**: Test all filter combinations

- [ ] Step 37: Integrate filters with receipt list
  - **Task**: Connect filter bar to receipt list, update API calls with filter params, debounce search input, persist filter state in URL
  - **Files**:
    - `frontend/src/pages/Receipts.tsx`: Add filter integration
    - `frontend/src/hooks/useReceipts.ts`: Add filter params to query
  - **Step Dependencies**: Step 33, Step 36
  - **User Instructions**: Test filtering and search functionality

## 15. Categories Management

- [ ] Step 38: Create category management page
  - **Task**: Build page to list, create, edit, delete categories. Include color picker, name validation, delete confirmation
  - **Files**:
    - `frontend/src/pages/Categories.tsx`: Category management page
    - `frontend/src/components/CategoryForm.tsx`: Create/edit category form
    - `frontend/src/components/CategoryList.tsx`: Category list component
    - `frontend/src/hooks/useCategories.ts`: Category operations hook
  - **Step Dependencies**: Step 25, Step 28
  - **User Instructions**: Test category CRUD operations

- [ ] Step 39: Integrate categories into receipt forms
  - **Task**: Update verification and edit forms to use category API, show category colors, handle category creation from receipt form
  - **Files**:
    - `frontend/src/components/VerificationForm.tsx`: Update category selector
    - `frontend/src/components/EditReceiptForm.tsx`: Update category selector
  - **Step Dependencies**: Step 31, Step 38
  - **User Instructions**: Test category selection in receipt forms

## 16. Dashboard

- [ ] Step 40: Create dashboard page
  - **Task**: Build dashboard with summary cards (total receipts, total spent, this month), category breakdown chart, recent receipts list
  - **Files**:
    - `frontend/src/pages/Dashboard.tsx`: Dashboard page
    - `frontend/src/components/StatsCard.tsx`: Stat card component
    - `frontend/src/components/CategoryChart.tsx`: Category breakdown visualization
    - `frontend/src/hooks/useDashboard.ts`: Dashboard data hook
  - **Step Dependencies**: Step 25, Step 28
  - **User Instructions**: Test dashboard with sample data

## 17. Export Feature

- [ ] Step 41: Implement CSV export functionality
  - **Task**: Create export button, call export API with current filters, trigger CSV download, show loading state
  - **Files**:
    - `frontend/src/components/ExportButton.tsx`: Export component
    - `frontend/src/utils/csvDownload.ts`: CSV download utility
    - `frontend/src/pages/Receipts.tsx`: Add export button
  - **Step Dependencies**: Step 25, Step 37
  - **User Instructions**: Test CSV export with various filters

## 18. Stripe Integration

- [ ] Step 42: Setup Stripe backend integration
  - **Task**: Install Stripe SDK, create checkout session endpoint, create webhook endpoint for subscription events, update user subscription tier on webhook
  - **Files**:
    - `backend/src/routes/stripe.ts`: Stripe routes (POST /api/stripe/checkout, POST /api/stripe/webhook)
    - `backend/src/services/stripeService.ts`: Stripe operations
    - `backend/src/middleware/stripeWebhook.ts`: Webhook signature verification
  - **Step Dependencies**: Step 12
  - **User Instructions**: Set up Stripe account, add API keys to .env, configure webhook endpoint in Stripe dashboard

- [ ] Step 43: Create subscription management UI
  - **Task**: Build subscription page showing current tier, upgrade button, Stripe Checkout integration, subscription status display
  - **Files**:
    - `frontend/src/pages/Subscription.tsx`: Subscription management page
    - `frontend/src/components/SubscriptionCard.tsx`: Tier display component
    - `frontend/src/services/stripeApi.ts`: Stripe API calls
  - **Step Dependencies**: Step 25, Step 28, Step 42
  - **User Instructions**: Test Stripe checkout flow (use test mode)

## 19. PWA Features

- [ ] Step 44: Create PWA manifest and icons
  - **Task**: Create manifest.json with app metadata, generate app icons (multiple sizes), configure display mode, theme colors
  - **Files**:
    - `frontend/public/manifest.json`: PWA manifest
    - `frontend/public/icons/`: App icons (192x192, 512x512, etc.)
    - `frontend/index.html`: Add manifest link
  - **Step Dependencies**: Step 3
  - **User Instructions**: Generate app icons using a tool like PWA Asset Generator

- [ ] Step 45: Implement service worker
  - **Task**: Create service worker for offline support, cache API responses, cache static assets, offline fallback page
  - **Files**:
    - `frontend/public/sw.js`: Service worker
    - `frontend/src/utils/registerSW.ts`: Service worker registration
    - `frontend/src/App.tsx`: Register service worker
  - **Step Dependencies**: Step 44
  - **User Instructions**: Test offline functionality

- [ ] Step 46: Add PWA install prompt
  - **Task**: Implement install prompt that shows after 3+ visits, handle beforeinstallprompt event, show custom install button
  - **Files**:
    - `frontend/src/components/InstallPrompt.tsx`: Install prompt component
    - `frontend/src/hooks/useInstallPrompt.ts`: Install prompt logic
    - `frontend/src/components/Layout.tsx`: Add install prompt
  - **Step Dependencies**: Step 45
  - **User Instructions**: Test install prompt on mobile device

## 20. Cleanup Job

- [ ] Step 47: Implement 30-day cleanup service
  - **Task**: Create cleanup script that finds expired receipts (expires_at < NOW()), deletes from S3 and database, add to cron job or scheduled task
  - **Files**:
    - `backend/src/services/cleanupService.ts`: Cleanup logic
    - `backend/src/scripts/cleanup.ts`: Cleanup script entry point
    - `backend/package.json`: Add cleanup script
  - **Step Dependencies**: Step 14, Step 18
  - **User Instructions**: Set up cron job or scheduled task to run cleanup daily (e.g., using node-cron or system cron)

## 21. Error Handling & Edge Cases

- [ ] Step 48: Enhance error handling across application
  - **Task**: Add comprehensive error boundaries, improve error messages, handle network failures, add retry logic for failed extractions, handle edge cases (empty states, no results)
  - **Files**:
    - `frontend/src/components/ErrorBoundary.tsx`: React error boundary
    - `frontend/src/components/EmptyState.tsx`: Empty state component
    - `frontend/src/utils/errorHandling.ts`: Error handling utilities
    - Multiple files: Add error handling to components
  - **Step Dependencies**: All previous steps
  - **User Instructions**: Test error scenarios (network offline, API failures, invalid data)

## 22. Testing

- [ ] Step 49: Setup testing infrastructure
  - **Task**: Install testing dependencies (Jest, React Testing Library, Playwright), configure test scripts, create test utilities
  - **Files**:
    - `frontend/package.json`: Add test dependencies and scripts
    - `backend/package.json`: Add test dependencies and scripts
    - `frontend/jest.config.js`: Jest configuration
    - `backend/jest.config.js`: Jest configuration
    - `frontend/src/utils/testUtils.tsx`: Test utilities
  - **Step Dependencies**: Step 2, Step 3
  - **User Instructions**: Run `npm install` to install test dependencies

- [ ] Step 50: Write unit tests for utilities and services
  - **Task**: Write tests for validation functions, formatters, API clients, database models, business logic services
  - **Files**:
    - `frontend/src/utils/__tests__/`: Unit tests for utilities
    - `backend/src/services/__tests__/`: Unit tests for services
    - `backend/src/models/__tests__/`: Unit tests for models
  - **Step Dependencies**: Step 49
  - **User Instructions**: Run `npm test` to execute tests

- [ ] Step 51: Write integration tests for API endpoints
  - **Task**: Write tests for all API routes, test authentication, test database operations, test file uploads
  - **Files**:
    - `backend/src/routes/__tests__/`: Integration tests for routes
  - **Step Dependencies**: Step 49, Step 21, Step 22
  - **User Instructions**: Run integration tests with test database

- [ ] Step 52: Write E2E tests for critical flows
  - **Task**: Write Playwright tests for: login → upload → extract → verify → save → view → export flow
  - **Files**:
    - `e2e/tests/`: E2E test files
    - `playwright.config.ts`: Playwright configuration
  - **Step Dependencies**: Step 49
  - **User Instructions**: Run `npm run test:e2e` to execute E2E tests

## 23. Final Polish

- [ ] Step 53: Add loading states and optimizations
  - **Task**: Add skeleton loaders, optimize images, implement code splitting, add performance monitoring
  - **Files**:
    - `frontend/src/components/SkeletonLoader.tsx`: Loading skeleton
    - Multiple files: Add loading states
  - **Step Dependencies**: All previous steps
  - **User Instructions**: Test performance with Lighthouse

- [ ] Step 54: Accessibility improvements
  - **Task**: Add ARIA labels, keyboard navigation, focus management, screen reader support, color contrast checks
  - **Files**:
    - Multiple component files: Add accessibility attributes
  - **Step Dependencies**: All previous steps
  - **User Instructions**: Test with screen reader and keyboard navigation

- [ ] Step 55: Documentation and deployment preparation
  - **Task**: Update README with setup instructions, add API documentation, create deployment guides, add environment variable documentation
  - **Files**:
    - `README.md`: Complete setup and deployment guide
    - `docs/API.md`: API endpoint documentation
    - `docs/DEPLOYMENT.md`: Deployment instructions
  - **Step Dependencies**: All previous steps
  - **User Instructions**: Review documentation for completeness

---

## Summary

This implementation plan breaks down the ReceiptAI project into 55 manageable steps, organized into logical phases:

1. **Foundation (Steps 1-3)**: Project structure and initial setup
2. **Database (Steps 4-7)**: Schema design and migrations
3. **Backend Core (Steps 8-10)**: Express setup and configuration
4. **Authentication (Steps 11-13)**: Google OAuth and JWT
5. **Storage & AI (Steps 14-17)**: AWS S3 and OpenAI integration
6. **Data Layer (Steps 18-20)**: Models and services
7. **API (Steps 21-23)**: REST endpoints
8. **Frontend Core (Steps 24-26)**: React setup and auth
9. **Design System (Steps 27-28)**: Styles and components
10. **Features (Steps 29-41)**: Upload, verification, management, search, export
11. **Enhancements (Steps 42-46)**: Stripe, PWA
12. **Operations (Step 47)**: Cleanup job
13. **Quality (Steps 48, 53-54)**: Error handling, polish, accessibility
14. **Testing (Steps 49-52)**: Unit, integration, E2E
15. **Documentation (Step 55)**: Final docs

**Key Considerations**:
- Each step modifies ≤20 files (most modify <10)
- Steps build logically on previous work
- User instructions included for external setup (AWS, Stripe, Google OAuth, etc.)
- Testing integrated throughout but consolidated at the end
- PWA and Stripe can be added incrementally without blocking core features

The plan ensures a systematic, testable implementation that can be executed step-by-step by a code generation AI.


