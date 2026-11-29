# HTTP-Only Cookie Authentication

This application uses **HTTP-only, secure cookies** for authentication, which is the most secure method for storing authentication tokens.

## How It Works

### Backend
- When a user logs in or registers, the backend sets two HTTP-only cookies:
  - `accessToken` - Valid for 7 days
  - `refreshToken` - Valid for 30 days
- These cookies are:
  - **HTTP-only**: Cannot be accessed via JavaScript (XSS protection)
  - **Secure**: Only sent over HTTPS in production
  - **SameSite**: Set to 'strict' in production, 'lax' in development (CSRF protection)

### Frontend
- All API requests automatically include cookies via `withCredentials: true` in axios
- The frontend **never** stores tokens in localStorage or regular cookies
- The frontend **cannot** access the tokens (they're HTTP-only)
- Token refresh happens automatically via the refresh endpoint

## Security Benefits

1. **XSS Protection**: HTTP-only cookies cannot be accessed by JavaScript, preventing XSS attacks from stealing tokens
2. **CSRF Protection**: SameSite attribute prevents cross-site request forgery
3. **Secure Transmission**: Secure flag ensures cookies only sent over HTTPS in production
4. **Automatic Management**: Browser handles cookie storage and transmission automatically

## Implementation Details

### Backend Cookie Helper (`fintech-backend/utils/cookieHelper.js`)
- Sets cookies with proper security flags
- Automatically handles production vs development settings
- Clears cookies on logout

### Frontend Axios Config (`frontend/src/lib/api/config.js`)
- `withCredentials: true` ensures cookies are sent with every request
- Automatic token refresh on 401 errors
- No manual token management needed

### Auth Context (`frontend/src/contexts/AuthContext.jsx`)
- Only stores user data (not tokens)
- Checks authentication by calling `/auth/me` endpoint
- Cookies are automatically sent with the request

## API Endpoints

### Login Flow
1. `POST /auth/login` - Send OTP
2. `POST /auth/login/verify` - Verify OTP, backend sets cookies
3. Frontend receives user data (no tokens in response)

### Registration Flow
1. `POST /auth/register` - Send OTP
2. `POST /auth/register/verify` - Verify OTP, backend sets cookies
3. Frontend receives user data (no tokens in response)

### Token Refresh
- `POST /auth/token/refresh` - Backend reads refresh token from cookie
- Backend sets new access token in cookie
- No request body needed

### Logout
- `POST /auth/logout` - Backend reads refresh token from cookie
- Backend clears all auth cookies
- No request body needed

## Development vs Production

### Development
- `secure: false` - Allows cookies over HTTP (localhost)
- `sameSite: 'lax'` - More permissive for local development

### Production
- `secure: true` - Only HTTPS
- `sameSite: 'strict'` - Maximum CSRF protection
- Can set `domain` if needed for subdomains

## CORS Configuration

The backend CORS is configured to:
- Allow credentials (`credentials: true`)
- Accept requests from configured frontend origins
- Properly handle preflight requests

## Important Notes

1. **Never** store tokens in localStorage or regular cookies
2. **Never** try to access tokens from JavaScript
3. **Always** use `withCredentials: true` in axios requests
4. **Always** ensure backend CORS allows credentials
5. Cookies are automatically sent by the browser - no manual handling needed
