# Booking System Troubleshooting Guide

## Common Issues and Solutions

### 1. 404 Error: GET http://localhost:5000/api/bookings 404 (Not Found)

**Problem**: The frontend is getting 404 errors when trying to access booking endpoints.

**Solutions**:

#### A. Check Backend Server Status
```bash
# Check if backend is running
curl http://localhost:5000/health

# Should return: {"status":"ok","db":true}
```

#### B. Restart Backend Server
```bash
# Navigate to backend directory
cd backend

# Kill any existing processes on port 5000
npx kill-port 5000

# Start the server
npm start
# or
node index.js
```

#### C. Verify Route Registration
The booking routes should be registered in `backend/index.js`:
```javascript
app.use('/api/bookings', bookingRouter);
```

### 2. Database Connection Issues

**Problem**: "Database connection failed" or "ETIMEDOUT" errors.

**Solutions**:

#### A. Check MySQL Status
```bash
# Linux/Mac
sudo service mysql status
# or
brew services list | grep mysql

# Windows
net start mysql
```

#### B. Start MySQL Service
```bash
# Linux
sudo service mysql start

# Mac
brew services start mysql

# Windows
net start mysql
```

#### C. Create Database
```sql
mysql -u root -p
CREATE DATABASE IF NOT EXISTS guze;
USE guze;
```

### 3. Bookings Table Not Found

**Problem**: "Table 'guze.bookings' doesn't exist" error.

**Solution**: The backend automatically creates the bookings table on startup. If it's not working:

#### A. Manual Table Creation
```sql
mysql -u root -p guze

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service VARCHAR(255) NOT NULL,
  number_of_people INT NOT NULL DEFAULT 1,
  booking_date DATE NOT NULL,
  booking_time TIME NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NULL,
  email VARCHAR(255) NOT NULL,
  status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_booking_date (booking_date),
  INDEX idx_booking_time (booking_time),
  INDEX idx_email (email),
  INDEX idx_status (status),
  INDEX idx_service (service),
  INDEX idx_booking_datetime (booking_date, booking_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### 4. CORS Issues

**Problem**: Frontend can't connect to backend due to CORS errors.

**Solution**: CORS is already enabled in the backend. If you still have issues:

```javascript
// In backend/index.js, make sure this line exists:
app.use(cors());
```

### 5. Environment Variables

**Problem**: Database connection fails due to missing environment variables.

**Solution**: Create a `.env` file in the backend directory:

```env
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=guze
MYSQL_PORT=3306
PORT=5000
```

### 6. Port Already in Use

**Problem**: "Port 5000 is already in use" error.

**Solution**:
```bash
# Find and kill process using port 5000
npx kill-port 5000

# Or on Windows
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F
```

## Testing the Booking System

### 1. Test Backend Endpoints
```bash
# Test health endpoint
curl http://localhost:5000/health

# Test get bookings
curl http://localhost:5000/api/bookings

# Test booking stats
curl http://localhost:5000/api/bookings/stats
```

### 2. Test Frontend
1. Open the admin dashboard
2. Navigate to `/bookings`
3. Check browser console for errors
4. Try creating a new booking

### 3. Manual Database Test
```sql
-- Insert a test booking
INSERT INTO bookings (service, number_of_people, booking_date, booking_time, first_name, last_name, email) 
VALUES ('Haircut & Styling', 1, '2024-02-15', '10:00:00', 'John', 'Doe', 'john@example.com');

-- Check if it was inserted
SELECT * FROM bookings;
```

## Quick Fix Script

Run this script to restart everything:

```bash
# Windows
cd backend
restart-backend.bat

# Linux/Mac
cd backend
node restart_and_test.js
```

## Still Having Issues?

1. **Check Backend Logs**: Look at the console output when starting the backend
2. **Check Browser Console**: Look for JavaScript errors in the frontend
3. **Verify Database**: Make sure MySQL is running and the `guze` database exists
4. **Check Ports**: Ensure port 5000 is available and not blocked by firewall
5. **Clear Browser Cache**: Sometimes cached requests cause issues

## Contact Support

If you're still having issues after trying these solutions, please provide:
- Backend console output
- Browser console errors
- Database connection status
- Operating system and version
