# ReceiptAI

AI-powered receipt and invoice extraction and organization system. Automatically extract key information from receipts using OpenAI GPT-4 Vision, verify the results, and organize your financial records.

## Features

- **Google OAuth Authentication**: Secure login with Google accounts
- **AI-Powered Extraction**: Automatically extract total amount, date, merchant, line items, and tax from receipts using GPT-4 Vision
- **User Verification**: Required verification workflow ensures data accuracy before saving
- **Document Management**: Upload, organize, search, and filter receipts
- **Category System**: Create and manage custom expense categories
- **CSV Export**: Export your receipts with filtering options
- **Progressive Web App**: Installable PWA with offline support
- **Subscription Tiers**: Free tier with limits, premium tier for unlimited usage

## Tech Stack

- **Frontend**: React + TypeScript + Vite (PWA)
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL
- **Storage**: AWS S3
- **AI**: OpenAI GPT-4 Vision
- **Authentication**: Google OAuth
- **Payments**: Stripe

## Project Structure

```
receiptai/
├── frontend/          # React PWA application
├── backend/           # Node.js/Express API server
├── database/          # Database migrations
└── docs/              # Documentation
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- AWS Account (for S3)
- OpenAI API key
- Google OAuth credentials
- Stripe account (for subscriptions)

### Installation

1. **Clone the repository** (if applicable)
   ```bash
   git clone <repository-url>
   cd context3
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables**
   - Copy `.env.example` to `.env` in the root directory
   - Copy `backend/.env.example` to `backend/.env`
   - Copy `frontend/.env.example` to `frontend/.env`
   - Fill in all required values (see Environment Variables section)

4. **Set up PostgreSQL database**
   - Create a new PostgreSQL database
   - Update the connection string in `backend/.env`

5. **Run database migrations**
   ```bash
   cd backend
   npm run migrate:up
   ```

6. **Start development servers**
   ```bash
   # Terminal 1: Backend
   npm run dev:backend

   # Terminal 2: Frontend
   npm run dev:frontend
   ```

7. **Access the application**
   - Frontend: http://localhost:5173 (or port shown in terminal)
   - Backend API: http://localhost:3000

## Environment Variables

### Root `.env`
- (Add any root-level environment variables if needed)

### Backend `.env`
See `backend/.env.example` for complete list. Key variables:
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret for JWT token signing
- `AWS_ACCESS_KEY_ID`: AWS access key for S3
- `AWS_SECRET_ACCESS_KEY`: AWS secret key for S3
- `AWS_S3_BUCKET`: S3 bucket name
- `OPENAI_API_KEY`: OpenAI API key
- `GOOGLE_CLIENT_ID`: Google OAuth client ID
- `GOOGLE_CLIENT_SECRET`: Google OAuth client secret
- `STRIPE_SECRET_KEY`: Stripe secret key
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook signing secret

### Frontend `.env`
See `frontend/.env.example` for complete list. Key variables:
- `VITE_API_BASE_URL`: Backend API base URL
- `VITE_GOOGLE_CLIENT_ID`: Google OAuth client ID

## Development

### Running in Development Mode

```bash
# Run both frontend and backend
npm run dev:frontend  # in one terminal
npm run dev:backend   # in another terminal
```

### Building for Production

```bash
npm run build:frontend
npm run build:backend
```

### Running Tests

```bash
npm test
```

## External Services Setup

### AWS S3
1. Create an S3 bucket
2. Create an IAM user with S3 read/write permissions
3. Add access keys to `backend/.env`

### Google OAuth
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs
6. Add client ID and secret to environment variables

### OpenAI
1. Sign up at [OpenAI](https://platform.openai.com/)
2. Generate an API key
3. Ensure GPT-4 Vision access is enabled
4. Add API key to `backend/.env`

### Stripe
1. Create a [Stripe account](https://stripe.com/)
2. Create products and prices for subscription tiers
3. Set up webhook endpoint
4. Add API keys to `backend/.env`

## Documentation

- [API Documentation](./docs/API.md) - API endpoint reference
- [Deployment Guide](./docs/DEPLOYMENT.md) - Production deployment instructions
- [Technical Specification](./TECHNICAL_SPECIFICATION.md) - Detailed technical specs
- [Implementation Plan](./IMPLEMENTATION_PLAN.md) - Step-by-step implementation guide

## License

MIT

