# Email Template for Password Reset

This file documents the email template being sent to users for password reset.

## Current Email Template (HTML)

The email sent by the backend is:

```html
<div style="font-family: Arial, sans-serif; padding: 20px;">
  <h2>Password Reset Request</h2>
  <p>Hi [USER_NAME],</p>
  <p>You requested a password reset. Here are two ways to reset your password:</p>
  
  <h3>Option 1: Using Reset Link</h3>
  <p><a href="[RESET_LINK]" style="background-color: #5b21b6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a></p>
  <p>Or copy this link: [RESET_LINK]</p>
  
  <h3>Option 2: Using OTP</h3>
  <p>Your One-Time Password (OTP): <strong>[OTP_CODE]</strong></p>
  <p>This OTP is valid for 10 minutes.</p>
  
  <p style="margin-top: 30px; color: #666;">If you didn't request this, please ignore this email.</p>
  <p style="color: #666;">Reset link and OTP expire in 1 hour and 10 minutes respectively.</p>
</div>
```

## Template Variables

| Variable | Example | Duration |
|----------|---------|----------|
| [USER_NAME] | John Doe | N/A |
| [RESET_LINK] | https://app.fleettrack.com?token=abc123xyz... | 1 hour |
| [OTP_CODE] | 123456 | 10 minutes |

## Email Subject

```
Subject: Password Reset Request - FleetTrack
```

## Email Configuration (Backend)

**File:** `backend/controllers/authController.js`

The email is sent using:
- **Service:** Gmail SMTP
- **Auth:** Using EMAIL_USER and EMAIL_PASS from environment
- **From:** EMAIL_USER
- **To:** User's registered email

### Code Reference

```javascript
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

await transporter.sendMail({
  to: user.email,
  subject: "Password Reset Request - FleetTrack",
  html: `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Password Reset Request</h2>
      <p>Hi ${user.name},</p>
      <p>You requested a password reset. Here are two ways to reset your password:</p>
      
      <h3>Option 1: Using Reset Link</h3>
      <p><a href="${resetLink}" style="background-color: #5b21b6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a></p>
      <p>Or copy this link: ${resetLink}</p>
      
      <h3>Option 2: Using OTP</h3>
      <p>Your One-Time Password (OTP): <strong>${otp}</strong></p>
      <p>This OTP is valid for 10 minutes.</p>
      
      <p style="margin-top: 30px; color: #666;">If you didn't request this, please ignore this email.</p>
      <p style="color: #666;">Reset link and OTP expire in 1 hour and 10 minutes respectively.</p>
    </div>
  `,
});
```

## Customizing the Email Template

To modify the email template, edit the `html` property in `backend/controllers/authController.js` in the `forgotPassword` function.

### Example: Add Company Logo

```html
<div style="font-family: Arial, sans-serif; padding: 20px;">
  <img src="https://your-domain.com/logo.png" alt="FleetTrack" style="width: 150px; margin-bottom: 20px;">
  <h2>Password Reset Request</h2>
  <!-- rest of template -->
</div>
```

### Example: Add Footer with Support

```html
<p style="margin-top: 30px; color: #666;">If you didn't request this, please ignore this email.</p>
<p style="color: #666;">Reset link and OTP expire in 1 hour and 10 minutes respectively.</p>

<!-- Add footer -->
<div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; color: #999; font-size: 12px;">
  <p>FleetTrack Support Team</p>
  <p>Email: support@fleettrack.com</p>
  <p>Need help? Visit our help center</p>
</div>
```

## Gmail Setup for Email Sending

### Prerequisites
1. Gmail account with 2FA enabled
2. App-specific password generated

### Step-by-step Setup

1. **Enable 2-Factor Authentication**
   - Go to myaccount.google.com
   - Left sidebar → Security
   - Enable "2-Step Verification"

2. **Generate App Password**
   - Go to myaccount.google.com/security
   - Left sidebar → Security
   - "App passwords"
   - Select "Mail" and "Windows Computer" (or your device)
   - Copy the 16-character password

3. **Update .env**
   ```bash
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=xxxx xxxx xxxx xxxx  # The 16-character password
   ```

4. **Restart Backend**
   ```bash
   npm restart
   ```

## Testing Email Sending

### Test 1: Check Backend Logs

When a password reset is requested, the backend should log:
```
Email sent to user@example.com
```

### Test 2: Check Gmail Sent Folder

- Login to your EMAIL_USER account
- Check "Sent" folder for the reset email

### Test 3: Test with Alternative Email

Use a test email service like:
- Mailtrap.io
- Ethereal Email
- Temporary email service

## Troubleshooting

### Email Not Sending

**Error:** "Invalid login credentials"
- **Solution:** Verify EMAIL_USER and EMAIL_PASS are correct
- Use app password, not regular Gmail password

**Error:** "Less secure app access turned off"
- **Solution:** 
  - Use 2FA and app password (recommended)
  - OR manually enable "Less secure app access" in Gmail

**Error:** "Error: connect ECONNREFUSED"
- **Solution:** Check internet connection, Gmail SMTP server might be temporarily unavailable

### Email Going to Spam

**Solution:**
1. Add sender email to contacts
2. Set up SPF and DKIM records if using custom domain
3. Use professional email template (avoid spam trigger words)

## Alternative Email Providers

To use a different email provider, update the transporter config:

### SendGrid

```javascript
const transporter = nodemailer.createTransport({
  host: "smtp.sendgrid.net",
  port: 587,
  auth: {
    user: "apikey",
    pass: process.env.SENDGRID_API_KEY,
  },
});
```

### AWS SES

```javascript
const transporter = nodemailer.createTransport({
  host: "email-smtp.[region].amazonaws.com",
  port: 587,
  auth: {
    user: process.env.AWS_SES_USER,
    pass: process.env.AWS_SES_PASS,
  },
});
```

### Office 365

```javascript
const transporter = nodemailer.createTransport({
  host: "smtp.office365.com",
  port: 587,
  auth: {
    user: process.env.OFFICE365_USER,
    pass: process.env.OFFICE365_PASS,
  },
});
```

## Email Analytics (Optional)

To track email opens and clicks, consider using:
- SendGrid (with analytics)
- Mailgun (with tracking)
- AWS SES with SNS notifications
- Custom email service integration

## Production Considerations

1. **Use Environment-Specific URLs**
   ```javascript
   const resetLink = process.env.NODE_ENV === 'production' 
     ? `https://app.fleettrack.com?token=${resetToken}`
     : `http://localhost:5173?token=${resetToken}`;
   ```

2. **Add Email Rate Limiting**
   - Limit reset emails per user (e.g., max 3 per hour)
   - Prevent abuse

3. **Monitor Email Failures**
   - Log failed emails
   - Alert admins on repeated failures

4. **Use Email Queues**
   - Don't send sync
   - Use Redis Queue or Bull for async email sending

5. **SSL/TLS Certificate**
   - Use HTTPS for reset links
   - Add certificate pinning

## Security Best Practices

1. **Never include password in email** ✅
2. **Use time-limited tokens** ✅ (1 hour)
3. **One-time use tokens** ✅ (cleared after use)
4. **HTTPS only** ✅ (for reset links)
5. **No sensitive data in email** ✅
6. **Rate limiting on reset** ⚠️ (TODO)
7. **IP whitelisting** ⚠️ (TODO)

## References

- [Nodemailer Documentation](https://nodemailer.com/)
- [Gmail SMTP Setup](https://support.google.com/a/answer/176600)
- [Security Best Practices - OWASP](https://owasp.org/www-community/attacks/Password_Reset_Poisoning)
