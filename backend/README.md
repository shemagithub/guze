# Guze Backend

A Node.js/Express backend API for the Guze project with MySQL database integration.

## 🚀 Quick Start

```bash
# Clone and navigate to backend
cd backend

# Run quick setup (creates .env, tests DB, sets up tables)
npm run quick-start

# Start the server
npm start
```

## 📋 Prerequisites

- **Node.js** (v14 or higher)
- **MySQL** (v5.7 or higher)
- **npm** or **yarn**

## 🛠️ Manual Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env` file in the backend directory:

```env
# Database Configuration
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=guze
MYSQL_PORT=3306

# JWT Secret
JWT_SECRET=your-secret-key-change-this-in-production

# Server Configuration
PORT=5000
```

### 3. Start MySQL

**Windows:**
```bash
net start mysql
```

**Linux/macOS:**
```bash
sudo service mysql start
# or
brew services start mysql
```

### 4. Setup Database

```bash
# Test connection
npm run test-db

# Setup database and tables
npm run setup-db
```

### 5. Start Server

```bash
# Development mode
npm run dev

# Production mode
npm start
```

## 📚 Available Scripts

| Script | Description |
|--------|-------------|
| `npm start` | Start the server in production mode |
| `npm run dev` | Start the server in development mode with auto-reload |
| `npm run quick-start` | Automated setup (creates .env, tests DB, sets up tables) |
| `npm run setup-db` | Create database and tables |
| `npm run test-db` | Test database connection |
| `npm run reset-db` | Reset database (recreate all tables) |

## 🔧 Troubleshooting

### Common Issues

1. **Database Connection Timeout**
   - Make sure MySQL is running
   - Check your .env configuration
   - Verify MySQL is listening on port 3306

2. **Access Denied Error**
   - Check MySQL username and password
   - Verify user has proper permissions

3. **Database Not Found**
   - Run `npm run setup-db` to create the database
   - Check if database name is correct in .env

### Testing Connection

```bash
# Test database connection
npm run test-db

# Test server health
curl https://backend.guzekustomz.com/health
```

## 📖 API Documentation

### Base URL
```
https://backend.guzekustomz.com/api
```

### Available Endpoints

- **Authentication**: `/api/auth/*`
- **Users**: `/api/users/*`
- **Products**: `/api/products/*`
- **Addresses**: `/api/addresses/*`
- **Wishlist**: `/api/wishlist/*`
- **Cart**: `/api/cart/*`
- **Gallery**: `/api/gallery/*`
- **Contact**: `/api/contact/*`
- **Booking**: `/api/booking/*`

### Health Check

```bash
curl https://backend.guzekustomz.com/health
```

Response:
```json
{
  "status": "ok",
  "db": true
}
```

## 🗄️ Database Schema

The application uses the following main tables:

- **users** - User accounts and profiles
- **products** - Product catalog
- **addresses** - User addresses
- **contacts** - Contact form submissions
- **wishlist** - User wishlist items
- **cart_items** - Shopping cart items
- **bookings** - Service bookings

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- CORS protection
- Input validation
- SQL injection prevention

## 📁 Project Structure

```
backend/
├── controllers/     # Route handlers
├── routes/         # API routes
├── services/       # Business logic
├── index.js        # Main server file
├── setup_database.js    # Database setup script
├── test_connection.js   # Connection test script
├── quick_start.js       # Quick setup script
└── DATABASE_SETUP_GUIDE.md  # Detailed setup guide
```

## 🚨 Error Handling

The server includes comprehensive error handling for:

- Database connection issues
- Authentication errors
- File upload errors
- Validation errors
- Network timeouts

## 📞 Support

For detailed setup instructions and troubleshooting, see:
- `DATABASE_SETUP_GUIDE.md` - Complete database setup guide
- `TROUBLESHOOTING_GUIDE.md` - Common issues and solutions

## 🔄 Development

```bash
# Start in development mode with auto-reload
npm run dev

# Test database connection
npm run test-db

# Reset database
npm run reset-db
```

## 📝 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| MYSQL_HOST | localhost | MySQL server host |
| MYSQL_USER | root | MySQL username |
| MYSQL_PASSWORD | (empty) | MySQL password |
| MYSQL_DATABASE | guze | Database name |
| MYSQL_PORT | 3306 | MySQL port |
| JWT_SECRET | your-secret-key | JWT signing secret |
| PORT | 5000 | Server port |
