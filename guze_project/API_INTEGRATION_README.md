# API Integration Guide

This document outlines the complete API integration for the Guze project, including authentication, user management, and backend connectivity.

## 🚀 Features Implemented

### Authentication System
- ✅ User registration with email verification
- ✅ User login with JWT tokens
- ✅ Email verification system
- ✅ Password reset functionality
- ✅ Protected routes
- ✅ Authentication context for state management

### User Management
- ✅ Profile picture upload
- ✅ User profile management
- ✅ Session management
- ✅ Logout functionality

### API Integration
- ✅ RESTful API endpoints
- ✅ Error handling and validation
- ✅ Network error handling
- ✅ Form data handling for file uploads

## 📁 File Structure

```
guze_project/
├── src/
│   ├── api/
│   │   └── userService.js          # API service functions
│   ├── components/
│   │   ├── ProtectedRoute.jsx      # Route protection component
│   │   └── ApiTest.jsx             # API testing component
│   ├── contexts/
│   │   └── AuthContext.jsx         # Authentication context
│   └── pages/
│       ├── Login/
│       │   └── index.jsx           # Login/Register page
│       └── Verification/
│           └── index.jsx           # Email verification page
```

## 🔧 Setup Instructions

### 1. Backend Setup

Make sure your backend server is running on `https://backend.guzekustomz.com`:

```bash
cd backend
npm install
npm start
```

### 2. Database Setup

Ensure your MySQL database is running and the users table has the required columns:

```sql
-- Check if verification columns exist
DESCRIBE users;

-- If not, run the verification setup script
-- See: backend/update_users_table_verification.sql
```

### 3. Environment Variables

Make sure your backend has the required environment variables:

```env
JWT_SECRET=your-secret-key
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=your_database_name
```

## 🔌 API Endpoints

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/register` | User registration |
| POST | `/api/auth/verify-email` | Email verification |
| POST | `/api/auth/resend-verification` | Resend verification code |
| GET | `/api/auth/verify` | Verify JWT token |

### User Management Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/users` | Create user with profile picture |
| GET | `/api/users` | Get all users |
| GET | `/api/users/:id` | Get user by ID |
| PUT | `/api/users/:id` | Update user profile |
| DELETE | `/api/users/:id` | Delete user |

## 🎯 Usage Examples

### 1. User Registration

```javascript
import { createUser } from '~api/userService.js';

const userData = {
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+1234567890',
  password: 'securepassword123',
  profilePicture: file // Optional
};

try {
  const response = await createUser(userData);
  console.log('User created:', response);
} catch (error) {
  console.error('Registration failed:', error.message);
}
```

### 2. User Login

```javascript
import { loginUser } from '~api/userService.js';

try {
  const response = await loginUser('john@example.com', 'securepassword123');
  console.log('Login successful:', response);
} catch (error) {
  console.error('Login failed:', error.message);
}
```

### 3. Using Authentication Context

```javascript
import { useAuth } from '~contexts/AuthContext';

const MyComponent = () => {
  const { user, login, logout, isAuthenticated } = useAuth();

  if (isAuthenticated()) {
    return <div>Welcome, {user.name}!</div>;
  }

  return <div>Please log in</div>;
};
```

### 4. Protected Routes

```javascript
import ProtectedRoute from '~components/ProtectedRoute';

// Require authentication
<ProtectedRoute>
  <ProfilePage />
</ProtectedRoute>

// Prevent authenticated users from accessing
<ProtectedRoute requireAuth={false}>
  <LoginPage />
</ProtectedRoute>
```

## 🔒 Security Features

### JWT Token Management
- Tokens are automatically stored in localStorage
- Token verification on app startup
- Automatic logout on token expiration
- Secure token transmission

### Email Verification
- 6-digit verification codes
- 10-minute expiration
- Resend functionality with cooldown
- Verification status tracking

### Form Validation
- Client-side validation for all forms
- Server-side validation for security
- Real-time error feedback
- Input sanitization

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors**
   - Ensure backend has CORS configured
   - Check if frontend and backend ports match

2. **Database Connection**
   - Verify MySQL service is running
   - Check database credentials
   - Ensure database exists

3. **Email Not Sending**
   - Check email service configuration
   - Verify SMTP settings
   - Check spam folder

4. **File Upload Issues**
   - Ensure file size is under 5MB
   - Check file type (images only)
   - Verify upload directory permissions

### Testing API Connection

Use the included `ApiTest` component to verify API connectivity:

```javascript
import ApiTest from '~components/ApiTest';

// Add to any page for testing
<ApiTest />
```

## 📝 API Response Format

### Success Response
```json
{
  "message": "Operation successful",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "email_verified": true
  },
  "token": "jwt_token_here"
}
```

### Error Response
```json
{
  "error": "Error message here"
}
```

## 🔄 State Management

The authentication state is managed through React Context:

- **User Data**: Stored in context and localStorage
- **Token**: Automatically managed
- **Loading States**: Handled for better UX
- **Error Handling**: Centralized error management

## 🚀 Next Steps

1. **Password Hashing**: Implement bcrypt for password security
2. **Refresh Tokens**: Add refresh token functionality
3. **Social Login**: Integrate OAuth providers
4. **Two-Factor Authentication**: Add 2FA support
5. **Rate Limiting**: Implement API rate limiting
6. **Logging**: Add comprehensive logging system

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review the backend logs
3. Test API endpoints directly
4. Check browser console for errors

---

**Note**: This integration assumes your backend is running on `https://backend.guzekustomz.com`. Update the `API_BASE_URL` in `userService.js` if your backend runs on a different port or domain.
