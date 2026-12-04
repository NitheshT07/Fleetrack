# Quick Start Guide - Data Isolation & Password Reset

## What's Fixed?

### ✅ User Data Isolation
- Each user now has a completely isolated dashboard
- Users can only see their own vehicles, expenses, and revenue
- No data leakage between users

### ✅ Password Reset with OTP & Email Link
- Forgot password now sends reset email
- Email includes both:
  - One-time password (OTP) - valid for 10 minutes
  - Reset link - valid for 1 hour
- Two ways to reset: OTP or link

---

## Setup Instructions

### 1. Update .env File

Add/update these variables in your `.env`:

```bash
# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-specific-password

# Frontend URL
FRONTEND_URL=http://localhost:5173

# JWT Secret
JWT_SECRET=your-secret-key-here

# MongoDB
MONGODB_URI=mongodb://localhost:27017/fleettrack

# Port
PORT=5000
```

**⚠️ Important: For Gmail:**
1. Enable 2-Factor Authentication
2. Generate an App Password (not your regular password)
3. Use the App Password in `EMAIL_PASS`

### 2. Restart Backend Server

```bash
cd backend
npm install  # If needed
npm start
```

### 3. Restart Frontend Server

```bash
cd frontend
npm install  # If needed
npm run dev
```

---

## Testing Guide

### Test 1: User Data Isolation

1. **Create & Login User 1**
   ```
   Email: user1@test.com
   Password: password123
   ```

2. **Add Sample Data for User 1**
   - Add Vehicle: "Truck-001"
   - Add Expense: ₹1000 for fuel
   - Add Revenue: ₹5000 for trip

3. **Logout & Create User 2**
   ```
   Email: user2@test.com
   Password: password123
   ```

4. **Verify User 2 Sees No Data**
   - Dashboard should be empty
   - Vehicles list should be empty
   - Expenses and Revenue should show 0

5. **Add User 2 Data**
   - Add Vehicle: "Van-001"
   - Add Expense: ₹500 for maintenance
   - Add Revenue: ₹3000 for trip

6. **Switch Back to User 1**
   - Logout
   - Login as User 1
   - Verify User 1 sees only their data (Truck-001, ₹1000, ₹5000)

✅ **Success**: Each user sees only their own data

---

### Test 2: Password Reset via Email Link

1. **On Login Page**
   - Click "Forgot Password"

2. **Enter Email**
   - Email: user1@test.com
   - Click "Send Reset Email"

3. **Check Gmail Inbox**
   - Subject: "Password Reset Request - FleetTrack"
   - Look for reset link and OTP

4. **Click Reset Link**
   - Opens ResetPassword page with token pre-filled
   - Link format: `http://localhost:5173?token=abc123xyz`

5. **Enter New Password**
   - New Password: `newpassword123`
   - Confirm: `newpassword123`
   - Click "Reset Password"

6. **Test New Password**
   - Redirected to login
   - Login with: `user1@test.com` / `newpassword123`

✅ **Success**: Password reset via link works

---

### Test 3: Password Reset via OTP

1. **On Login Page**
   - Click "Forgot Password"

2. **Enter Email**
   - Email: user1@test.com
   - Click "Send Reset Email"

3. **Check Gmail Inbox**
   - Copy the 6-digit OTP code

4. **On Reset Page (Manual)**
   - Don't click the link
   - Instead, go to: `http://localhost:5173`
   - Click "Forgot Password" then manually navigate to reset

5. **Select "Via OTP" Method**
   - Email: user1@test.com
   - OTP: [paste the 6-digit code]
   - New Password: `anotherpassword456`
   - Confirm: `anotherpassword456`
   - Click "Reset Password"

6. **Test New Password**
   - Login with: `user1@test.com` / `anotherpassword456`

✅ **Success**: Password reset via OTP works

---

## Common Issues & Fixes

### ❌ "Email not sending" Error

**Solution:**
1. Check `.env` has EMAIL_USER and EMAIL_PASS
2. For Gmail users:
   - Don't use your regular Gmail password
   - Generate an App Password from Google Account
   - Settings → Security → App passwords
3. Verify EMAIL_PASS is the 16-character app password

### ❌ "Invalid or expired token" Error

**Solution:**
- Reset links expire in 1 hour
- Request a new password reset email
- Check that server time is correct

### ❌ "Invalid or expired OTP" Error

**Solution:**
- OTP expires in 10 minutes
- Request a new password reset email
- Make sure you enter exactly 6 digits

### ❌ Users Still Seeing Each Other's Data

**Solution:**
1. Restart both frontend and backend servers
2. Clear browser cache/cookies
3. Logout completely
4. Login again
5. If issue persists, check console for errors

### ❌ "Unauthorized" Error on Dashboard

**Solution:**
- Your token may be expired
- Logout and login again
- Clear localStorage and try again

---

## API Endpoints Reference

### Authentication Endpoints

```javascript
// Forgot Password - Send Reset Email + OTP
POST /api/auth/forgot-password
Body: { email: "user@test.com" }
Response: { success: true, message: "...", email: "user@test.com" }

// Reset Password - Using Token or OTP
POST /api/auth/reset-password
Body: { 
  // Option A: Using token from email link
  token: "abc123xyz...",
  password: "newpassword123"
  
  // OR Option B: Using OTP
  // otp: "123456",
  // email: "user@test.com",
  // password: "newpassword123"
}
Response: { success: true, message: "Password reset successful" }
```

### Data Endpoints (All require userId in token)

```javascript
// Get User's Vehicles
GET /api/vehicles
Headers: { Authorization: "Bearer <token>" }

// Get User's Expenses
GET /api/expenses
Headers: { Authorization: "Bearer <token>" }

// Get User's Revenue
GET /api/revenues
Headers: { Authorization: "Bearer <token>" }

// Get Dashboard Stats (User-specific)
GET /api/dashboard
Headers: { Authorization: "Bearer <token>" }
```

---

## Architecture Overview

```
User Login
    ↓
JWT Token Generated (includes userId)
    ↓
User Request + Token
    ↓
authMiddleware Extracts userId
    ↓
Database Query with { userId } Filter
    ↓
Only User's Data Returned
```

---

## Database Schema Updates

### User Model
```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  password: String (hashed),
  phone: String,
  avatar: String,
  role: String,
  // NEW FIELDS:
  resetToken: String,        // For link-based reset
  resetTokenExpiry: Date,    // Expires in 1 hour
  resetOtp: String,          // 6-digit OTP
  resetOtpExpiry: Date,      // Expires in 10 minutes
  timestamps: true
}
```

### Revenue Model
```javascript
{
  _id: ObjectId,
  // NEW FIELD:
  userId: ObjectId (ref: User),  // User ownership
  vehicleId: ObjectId (ref: Vehicle),
  tripId: String,
  amount: Number,
  date: Date,
  startLocation: String,
  endLocation: String,
  distance: Number,
  notes: String,
  timestamps: true
}
```

---

## Features Implemented

### ✅ Data Isolation
- Vehicles filtered by userId
- Expenses filtered by userId
- Revenue filtered by userId
- Dashboard metrics user-specific
- No cross-user data access

### ✅ Password Reset
- Send reset email to user
- Generate OTP (6 digits, 10-min expiry)
- Generate reset token (link, 1-hour expiry)
- Reset via OTP or token
- Email with both methods
- Password validation
- Auto-redirect after reset

### ✅ Security
- JWT-based authentication
- Password hashing with bcrypt
- Token expiry validation
- Ownership verification
- Email confirmation

---

## Next Steps

1. ✅ Test data isolation with multiple users
2. ✅ Test password reset via link
3. ✅ Test password reset via OTP
4. ✅ Verify email sending works
5. Deploy to production with proper environment variables
6. Monitor reset attempt logs
7. Test with actual users

---

## Support

If you encounter any issues:

1. Check the browser console for error messages
2. Check server logs for backend errors
3. Verify all environment variables are set
4. Ensure MongoDB is running
5. Clear cache and try again
6. Restart both frontend and backend servers

---

**Last Updated:** December 2024
**Status:** ✅ Complete and Ready for Testing
