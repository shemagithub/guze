# Database Setup Guide

This guide will help you set up the MySQL database for the Guze project backend.

## Prerequisites

1. **MySQL Server** - Make sure MySQL is installed and running on your system
2. **Node.js** - Version 14 or higher
3. **npm** - Package manager

## Quick Setup

### 1. Start MySQL Service

**Windows:**
```bash
# Start MySQL service
net start mysql
# Or use Services.msc and start MySQL service
```

**Linux:**
```bash
sudo service mysql start
# Or
sudo systemctl start mysql
```

**macOS:**
```bash
brew services start mysql
# Or
sudo /usr/local/mysql/support-files/mysql.server start
```

### 2. Create Database and Tables

```bash
# Navigate to backend directory
cd backend

# Test database connection
npm run test-db

# If connection fails, set up the database
npm run setup-db

# Start the server
npm start
```

## Manual Setup

### 1. Create .env File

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

### 2. Create Database

Connect to MySQL and create the database:

```sql
mysql -u root -p
CREATE DATABASE guze;
USE guze;
```

### 3. Run Setup Script

```bash
node setup_database.js
```

## Troubleshooting

### Common Issues

#### 1. Connection Timeout (ETIMEDOUT)
```
Error: connect ETIMEDOUT
```

**Solutions:**
- Make sure MySQL is running
- Check if port 3306 is accessible
- Verify firewall settings
- Try increasing timeout values in connection config

#### 2. Access Denied
```
Error: ER_ACCESS_DENIED_ERROR
```

**Solutions:**
- Check username and password in .env file
- Verify MySQL user has proper permissions
- Try resetting MySQL root password

#### 3. Database Doesn't Exist
```
Error: ER_BAD_DB_ERROR
```

**Solutions:**
- Create the database manually: `CREATE DATABASE guze;`
- Run the setup script: `npm run setup-db`

#### 4. Connection Refused
```
Error: ECONNREFUSED
```

**Solutions:**
- Start MySQL service
- Check if MySQL is listening on port 3306
- Verify MySQL installation

### Testing Connection

```bash
# Test database connection
npm run test-db

# Test server health
curl http://localhost:5000/health
```

### Useful Commands

```bash
# Check MySQL status
sudo service mysql status

# Check if MySQL is running
ps aux | grep mysql

# Check MySQL port
netstat -tlnp | grep 3306

# Connect to MySQL
mysql -u root -p

# Show databases
SHOW DATABASES;

# Use database
USE guze;

# Show tables
SHOW TABLES;
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| MYSQL_HOST | localhost | MySQL server host |
| MYSQL_USER | root | MySQL username |
| MYSQL_PASSWORD | (empty) | MySQL password |
| MYSQL_DATABASE | guze | Database name |
| MYSQL_PORT | 3306 | MySQL port |
| JWT_SECRET | your-secret-key | JWT signing secret |
| PORT | 5000 | Server port |

## Database Schema

The setup script creates the following tables:

- **users** - User accounts and profiles
- **products** - Product catalog
- **addresses** - User addresses
- **contacts** - Contact form submissions
- **wishlist** - User wishlist items
- **cart_items** - Shopping cart items
- **bookings** - Service bookings

## Production Considerations

1. **Change default passwords** - Use strong, unique passwords
2. **Update JWT secret** - Use a secure, random JWT secret
3. **Configure SSL** - Enable SSL for database connections
4. **Set up backups** - Regular database backups
5. **Monitor performance** - Use connection pooling and monitoring

## Support

If you're still having issues:

1. Check the console output for specific error messages
2. Verify MySQL is running and accessible
3. Test connection with: `npm run test-db`
4. Check the troubleshooting section above
5. Review MySQL logs for additional details
