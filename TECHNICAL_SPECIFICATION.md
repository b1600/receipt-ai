# ReceiptAI Technical Specification

<specification_planning>
## Architecture Analysis
- **Stack**: React PWA frontend, Node.js/Express backend, PostgreSQL database, AWS S3 storage
- **Key Workflows**: Upload → Extract (OpenAI GPT-4 Vision) → Verify → Save → Organize/Export
- **Challenges**: Async processing, file cleanup, verification workflow, PWA offline support
- **Clarifications Needed**: Free tier limits, subscription pricing, backend hosting preference
</specification_planning>

## 1. System Overview

**Core Purpose**: AI-powered receipt/invoice extraction with mandatory user verification before saving.

**Key Workflows**:
1. User authenticates via Google OAuth
2. Upload document(s) → Store in S3 → Queue extraction
3. OpenAI GPT-4 Vision extracts fields → Return to user
4. User verifies/edits → Save to database
5. View, search, filter, export receipts

**Architecture**: React PWA (frontend) → REST API (backend) → PostgreSQL (data) → AWS S3 (files) → OpenAI API (extraction)

## 2. Project Structure

```
receiptai/
├── frontend/              # React PWA
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Route pages
│   │   ├── hooks/         # Custom React hooks
│   │   ├── services/      # API clients
│   │   ├── utils/         # Helpers
│   │   └── styles/        # Global styles
│   ├── public/
│   │   ├── manifest.json  # PWA manifest
│   │   └── sw.js          # Service worker
│   └── package.json
├── backend/               # Node.js/Express API
│   ├── routes/            # API endpoints
│   ├── models/            # Database models
│   ├── services/          # Business logic
│   │   ├── openai.js      # GPT-4 Vision integration
│   │   ├── s3.js          # AWS S3 operations
│   │   └── cleanup.js     # 30-day retention job
│   ├── middleware/        # Auth, validation
│   └── config/            # Database, env config
└── database/
    └── migrations/        # Schema migrations
```

## 3. Feature Specification

### 3.1 Authentication (Google OAuth)
- **Flow**: OAuth 2.0 with Google → JWT token → Session management
- **Implementation**: `passport-google-oauth20` or `@react-oauth/google`
- **Storage**: User ID, email, name in `users` table
- **Error Handling**: Invalid token, expired session, OAuth failure

### 3.2 Document Upload
- **Formats**: PDF, JPG, PNG, WEBP (max 10MB per file, 50MB batch)
- **UI**: Drag-drop zone with preview thumbnails
- **Flow**: Client → Backend → S3 (generate presigned URL) → Return S3 key
- **Validation**: File type, size, virus scan (optional)
- **Edge Cases**: Network failure, duplicate uploads, corrupted files

### 3.3 AI Data Extraction
- **API**: OpenAI GPT-4 Vision (`gpt-4-vision-preview`)
- **Prompt**: Structured JSON extraction request for: total_amount, date, merchant, line_items[], tax_amount
- **Process**: S3 file → Base64 encode → OpenAI API → Parse JSON → Confidence scoring
- **Response Format**:
```json
{
  "total_amount": 45.99,
  "date": "2024-01-15",
  "merchant": "Coffee Shop",
  "line_items": [{"name": "Latte", "price": 5.99}],
  "tax_amount": 3.60,
  "confidence": 0.92
}
```
- **Error Handling**: API failures, unreadable images, rate limits, timeout (30s)

### 3.4 Verification Workflow
- **Requirement**: Must verify before saving (blocking UI)
- **UI**: Form with extracted fields (editable) + category selector + tags input
- **Validation**: Required fields (amount, date, merchant), amount > 0, valid date
- **Save**: Create receipt record + mark as verified

### 3.5 Data Organization
- **Search**: Full-text on merchant, category, tags
- **Filters**: Date range, merchant, amount range, category, verified status
- **Sort**: Date (desc), amount (desc/asc), merchant (A-Z)
- **Categories**: User-defined (CRUD operations)

### 3.6 Export to CSV
- **Fields**: All receipt fields + original file URL
- **Filtering**: Apply current search/filter state
- **Format**: Standard CSV with headers, UTF-8 encoding

### 3.7 PWA Features
- **Manifest**: Icons, theme, display mode
- **Service Worker**: Cache API responses, offline fallback
- **Install Prompt**: Show after 3+ visits

## 4. Database Schema

### 4.1 Tables

**users**
- `id` UUID PRIMARY KEY
- `google_id` VARCHAR(255) UNIQUE
- `email` VARCHAR(255) UNIQUE NOT NULL
- `name` VARCHAR(255)
- `subscription_tier` ENUM('free', 'premium') DEFAULT 'free'
- `stripe_customer_id` VARCHAR(255)
- `created_at` TIMESTAMP
- `updated_at` TIMESTAMP

**receipts**
- `id` UUID PRIMARY KEY
- `user_id` UUID REFERENCES users(id) ON DELETE CASCADE
- `s3_key` VARCHAR(500) NOT NULL
- `total_amount` DECIMAL(10,2) NOT NULL
- `date` DATE NOT NULL
- `merchant` VARCHAR(255) NOT NULL
- `category_id` UUID REFERENCES categories(id)
- `tax_amount` DECIMAL(10,2)
- `line_items` JSONB
- `tags` TEXT[]
- `is_verified` BOOLEAN DEFAULT false
- `extraction_confidence` DECIMAL(3,2)
- `created_at` TIMESTAMP
- `updated_at` TIMESTAMP
- `expires_at` TIMESTAMP (created_at + 30 days)
- INDEX: user_id, date, merchant, category_id, is_verified

**categories**
- `id` UUID PRIMARY KEY
- `user_id` UUID REFERENCES users(id) ON DELETE CASCADE
- `name` VARCHAR(100) NOT NULL
- `color` VARCHAR(7) (hex code)
- `created_at` TIMESTAMP
- UNIQUE(user_id, name)

## 5. Server Actions

### 5.1 Database Actions

**createReceipt(userId, receiptData)**
- Insert receipt with user_id, set expires_at
- Return receipt object

**getReceipts(userId, filters, pagination)**
- Query with WHERE user_id + filters
- Support pagination (limit/offset)
- Return array + total count

**updateReceipt(receiptId, userId, updates)**
- Verify ownership, update fields
- Return updated receipt

**deleteReceipt(receiptId, userId)**
- Verify ownership, delete from DB + S3

**createCategory(userId, categoryData)**
- Check uniqueness, insert category

**getCategories(userId)**
- Return user's categories

### 5.2 Other Actions

**extractReceiptData(s3Key)**
- Download from S3 → Base64 → OpenAI API
- Parse response, return structured data

**uploadToS3(file, userId)**
- Generate key: `users/{userId}/receipts/{timestamp}-{filename}`
- Upload via AWS SDK, return key

**cleanupExpiredFiles()**
- Cron job (daily): Find receipts where expires_at < NOW()
- Delete from S3 + database

**exportToCSV(userId, filters)**
- Query receipts, format as CSV
- Return CSV string

## 6. Design System

### 6.1 Visual Style
- **Colors**: Primary #3B82F6, Success #10B981, Error #EF4444, Neutral #6B7280
- **Typography**: Inter (sans-serif), 16px base, weights 400/500/600
- **Spacing**: 4px grid (4, 8, 12, 16, 24, 32px)
- **Components**: Rounded corners (8px), shadows (sm/md), transitions (200ms)

### 6.2 Core Components
- **Button**: Primary/secondary/ghost variants, loading state
- **Input**: Text, number, date, select with validation states
- **Card**: Receipt card with image preview, metadata
- **Modal**: Verification dialog, confirmation dialogs
- **UploadZone**: Drag-drop area with preview grid

## 7. Component Architecture

### 7.1 Server Components (if using Next.js)
- **Dashboard**: Fetch stats server-side, pass to client
- **ReceiptList**: Initial data fetch, client-side filtering

### 7.2 Client Components
- **UploadZone**: File handling, progress, preview
- **VerificationForm**: Editable fields, category/tag selection
- **ReceiptCard**: Display receipt, actions (edit/delete)
- **FilterBar**: Search + filter controls
- **State**: React Context or Zustand for global state

## 8. Authentication & Authorization

- **Google OAuth**: `@react-oauth/google` (frontend) + verify token (backend)
- **JWT**: Issue JWT on successful OAuth, store in httpOnly cookie
- **Protected Routes**: Require valid JWT, redirect to login if invalid
- **Session**: 7-day expiration, refresh on activity

## 9. Data Flow

1. **Upload**: Client → API → S3 → Return key → Queue extraction
2. **Extraction**: Background job → OpenAI → Store result → Notify client (WebSocket/polling)
3. **Verification**: Client edits → API validates → Save to DB
4. **View**: Client → API (with filters) → Return receipts → Render

## 10. Stripe Integration

- **Products**: Free tier (10 receipts/month), Premium ($9.99/month, unlimited)
- **Flow**: User selects plan → Stripe Checkout → Webhook updates subscription_tier
- **Webhook**: Handle `checkout.session.completed`, `customer.subscription.updated/deleted`
- **Limits**: Middleware checks tier before upload/actions

## 11. Testing Strategy

- **Unit**: Extract functions, validation, formatters
- **Integration**: API endpoints, database operations, S3 uploads
- **E2E**: Full user flows (upload → verify → export)
- **Tools**: Jest, React Testing Library, Playwright


