# Immediate Salary - Frontend

A comprehensive React frontend for the Immediate Salary application, built with Vite, React, and shadcn/ui components.

## Features

- ✅ Complete API integration for all backend endpoints
- ✅ Authentication with OTP and 2FA support
- ✅ Loan application management
- ✅ KYC verification (DigiLocker & Manual)
- ✅ Document upload and management
- ✅ Admin dashboard
- ✅ Responsive UI with shadcn/ui components
- ✅ Protected routes and role-based access

## Tech Stack

- **React 19** - UI library
- **Vite** - Build tool
- **React Router** - Routing
- **Axios** - HTTP client
- **shadcn/ui** - UI components
- **Tailwind CSS** - Styling

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file in the root directory:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

## Project Structure

```
src/
├── api/              # API service layer
│   ├── auth.js       # Authentication endpoints
│   ├── loan.js       # Loan endpoints
│   ├── kyc.js        # KYC endpoints
│   ├── documents.js  # Document endpoints
│   ├── admin.js      # Admin endpoints
│   ├── utility.js    # Utility endpoints
│   └── config.js     # Axios configuration
├── components/       # React components
│   ├── ui/          # shadcn/ui components
│   ├── ProtectedRoute.jsx
│   └── AdminRoute.jsx
├── contexts/        # React contexts
│   └── AuthContext.jsx
├── pages/          # Page components
│   ├── Login.jsx
│   ├── Register.jsx
│   ├── Dashboard.jsx
│   ├── LoanEligibility.jsx
│   ├── LoanCalculate.jsx
│   ├── LoanApplications.jsx
│   ├── LoanApplicationDetail.jsx
│   ├── KYC.jsx
│   ├── Documents.jsx
│   └── AdminDashboard.jsx
├── lib/            # Utilities
│   └── utils.js
└── App.jsx         # Main app component with routing
```

## API Integration

All API endpoints are integrated and organized by module:

- **Auth API** (`/api/auth`) - Registration, login, OTP, 2FA
- **Loan API** (`/api/loan`) - Eligibility, applications, calculations
- **KYC API** (`/api/kyc`) - DigiLocker, selfie verification
- **Documents API** (`/api/documents`) - Bank statements, residence proof, references, E-Sign
- **Admin API** (`/api/admin`) - Dashboard, user management, application review
- **Utility API** (`/api/utility`) - Pincode, IFSC validation

## Authentication Flow

1. User registers/logs in with mobile number
2. OTP is sent to mobile
3. User verifies OTP
4. Access token and refresh token are stored
5. Token is automatically included in API requests
6. Token refresh is handled automatically on 401 errors

## Routes

- `/login` - Login page
- `/register` - Registration page
- `/dashboard` - User dashboard (protected)
- `/loan/eligibility` - Check loan eligibility (protected)
- `/loan/calculate` - Calculate and apply for loan (protected)
- `/loan/applications` - View all applications (protected)
- `/loan/applications/:id` - Application details (protected)
- `/kyc` - KYC verification (protected)
- `/documents` - Document management (protected)
- `/admin` - Admin dashboard (admin only)

## Components

All shadcn/ui components are available:
- Accordion, Alert, Alert Dialog, Badge
- Breadcrumb, Button, Calendar, Card
- Checkbox, Collapsible, Dialog
- Field, Input, Input OTP
- Pagination, Sheet, Spinner
- Table, Tabs

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:5000/api/v1` |

## Build

```bash
npm run build
```

## Preview

```bash
npm run preview
```

## Notes

- All API calls include automatic token refresh
- Protected routes redirect to login if not authenticated
- Admin routes require admin role
- File uploads use FormData for multipart/form-data
- Error handling is implemented across all API calls
