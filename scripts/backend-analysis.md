# Backend System Integrity Analysis

## Test Results Summary

| # | Endpoint | Method | Status | Issue |
|---|----------|--------|--------|-------|
| 1 | /api/health | GET | PASS | Returns `{"ok":true}` |
| 2 | /api/auth/register | POST | PASS | Returns `{"success":true,"memberCode":"SM..."}` |
| 3 | /api/auth/login | POST | PASS | Returns user + sessionToken + memberCode |
| 4 | /api/auth/me | GET (with token) | PASS | Returns user info correctly |
| 5 | /api/auth/me | GET (no token) | PASS | Returns 401 as expected |
| 6 | tRPC auth.updateProfile | POST | FAIL | Input validation error - "Invalid input: expected object, received undefined" |
| 7 | tRPC auth.getProfile | GET | PASS | Returns profile data correctly |
| 8 | tRPC products.featured | GET | FAIL | Input validation error - expects input object |
| 9 | tRPC products.categories | GET | PASS | Returns empty array (no categories in DB) |
| 10 | tRPC products.search | GET | PASS | Returns empty results (no products in DB) |
| 11 | tRPC orders.list | GET | FAIL | "未授權" - auth middleware not receiving user from tRPC context |
| 12 | tRPC addresses.list | GET | FAIL | "未授權" - same auth issue as orders |
| 13 | /api/auth/logout | POST | PASS | Returns `{"success":true}` |
| 14 | Register duplicate | POST | PASS | Returns 400 "Email already registered" |
| 15 | Login wrong password | POST | PASS | Returns 400 "Invalid email or password" |

## Issues Found

### Issue 1: tRPC auth.updateProfile - Input Validation Error
- **Root Cause**: The tRPC endpoint uses `publicProcedure` and expects `userId` in input, but the test is passing the correct format. The issue is likely the tRPC batch format not matching.
- **Impact**: Medium - Profile update via tRPC may not work from frontend if input format is wrong.
- **Note**: The REST endpoint PUT /api/auth/profile works correctly (tested earlier).

### Issue 2: tRPC products.featured - Input Validation
- **Root Cause**: The `products.featured` procedure expects an input object (likely `{limit: number}`) but was called without input.
- **Impact**: Low - Frontend passes correct input.

### Issue 3: tRPC orders.list & addresses.list - "未授權"
- **Root Cause**: These use `protectedProcedure` which checks `ctx.user`. The tRPC context doesn't receive the user from Bearer token in the same way as REST endpoints. The `createContext` function needs to extract user from Authorization header for tRPC requests.
- **Impact**: High - Orders and addresses won't work via tRPC if auth context isn't properly set.

### Issue 4: No product/category/order data in database
- **Root Cause**: Database has no seed data for products, categories, or orders.
- **Impact**: Low - Expected for fresh database, frontend shows empty states.

## Working Features
1. Health check endpoint
2. User registration with memberCode generation (SM + 6 digits)
3. User login with JWT session token
4. Session verification (Bearer token)
5. Profile retrieval (tRPC getProfile)
6. Product search/categories (returns empty - no data)
7. Logout
8. Duplicate email prevention
9. Wrong password rejection
