# Users API Documentation

This document describes the upgraded Users API endpoints for managing user accounts with full CRUD operations, profile image uploads, and advanced features.

## Database Setup

First, run the SQL script to create the users table:

```sql
-- Run the create_users_table.sql file in your MySQL database
```

## API Endpoints

### Base URL
```
http://localhost:5000/api/users
```

## 👤 **CRUD Operations**

### 1. Create User
**POST** `/api/users`

Creates a new user account with optional profile image upload.

**Request Body (Form Data):**
- `name` (required): User's full name
- `email` (required): User's email address (must be unique)
- `phone` (optional): User's phone number
- `password` (required): User's password
- `role` (optional): User role (default: 'user')
- `status` (optional): User status (default: 'active')
- `profileImage` (optional): Profile image file

**Form Data Example:**
```
name: John Doe
email: john.doe@example.com
phone: +1234567890
password: securepassword123
role: user
status: active
profileImage: [file upload]
```

**Expected Response (201 Created):**
```json
{
  "message": "User created successfully",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "phone": "+1234567890",
    "role": "user",
    "status": "active",
    "profile_image": "1705312200000-123456789-image.jpg",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### 2. Get All Users
**GET** `/api/users`

Retrieves all users ordered by creation date (newest first).

**Response (200 OK):**
```json
{
  "message": "Users retrieved successfully",
  "count": 2,
  "users": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phone": "+1234567890",
      "role": "user",
      "status": "active",
      "profile_image": "1705312200000-123456789-image.jpg",
      "created_at": "2024-01-15T10:30:00.000Z",
      "updated_at": "2024-01-15T10:30:00.000Z"
    },
    {
      "id": 2,
      "name": "Jane Smith",
      "email": "jane.smith@example.com",
      "phone": "+1987654321",
      "role": "admin",
      "status": "active",
      "profile_image": null,
      "created_at": "2024-01-15T09:00:00.000Z",
      "updated_at": "2024-01-15T09:00:00.000Z"
    }
  ]
}
```

---

### 3. Get User by ID
**GET** `/api/users/:id`

Retrieves a specific user by their ID.

**Example:**
```bash
GET /api/users/1
```

**Response (200 OK):**
```json
{
  "message": "User retrieved successfully",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "phone": "+1234567890",
    "role": "user",
    "status": "active",
    "profile_image": "1705312200000-123456789-image.jpg",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### 4. Update User
**PUT** `/api/users/:id`

Updates an existing user. Only include the fields you want to update.

**Request Body (Form Data):**
- `name` (optional): User's full name
- `email` (optional): User's email address
- `phone` (optional): User's phone number
- `password` (optional): User's password
- `role` (optional): User role
- `status` (optional): User status
- `profileImage` (optional): New profile image file

**Form Data Example:**
```
name: John Smith
phone: +1234567899
role: staff
profileImage: [new file upload]
```

**Response (200 OK):**
```json
{
  "message": "User updated successfully",
  "user": {
    "id": 1,
    "name": "John Smith",
    "email": "john.doe@example.com",
    "phone": "+1234567899",
    "role": "staff",
    "status": "active",
    "profile_image": "1705312300000-987654321-newimage.jpg",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T12:00:00.000Z"
  }
}
```

---

### 5. Delete User
**DELETE** `/api/users/:id`

Deletes a user by ID.

**Example:**
```bash
DELETE /api/users/1
```

**Response (200 OK):**
```json
{
  "message": "User deleted successfully",
  "deletedUser": {
    "id": 1,
    "name": "John Smith",
    "email": "john.doe@example.com",
    "phone": "+1234567899",
    "role": "staff",
    "status": "active",
    "profile_image": "1705312300000-987654321-newimage.jpg"
  }
}
```

---

## 🔍 **Advanced Features**

### 6. Search Users
**GET** `/api/users/search?q=search_term&role=user&status=active`

Searches users by various criteria.

**Query Parameters:**
- `q`: Search in name, email, or phone
- `role`: Filter by user role
- `status`: Filter by user status

**Example:**
```bash
GET /api/users/search?q=john&role=user&status=active
```

**Response:**
```json
{
  "message": "Search completed successfully",
  "filters": {
    "q": "john",
    "role": "user",
    "status": "active"
  },
  "count": 1,
  "users": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phone": "+1234567890",
      "role": "user",
      "status": "active",
      "profile_image": "1705312200000-123456789-image.jpg",
      "created_at": "2024-01-15T10:30:00.000Z",
      "updated_at": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

---

### 7. Get Users by Role
**GET** `/api/users/role/:role`

Retrieves all users with a specific role.

**Example:**
```bash
GET /api/users/role/admin
```

**Response:**
```json
{
  "message": "Users retrieved by role successfully",
  "role": "admin",
  "count": 1,
  "users": [
    {
      "id": 2,
      "name": "Jane Smith",
      "email": "jane.smith@example.com",
      "phone": "+1987654321",
      "role": "admin",
      "status": "active",
      "profile_image": null,
      "created_at": "2024-01-15T09:00:00.000Z",
      "updated_at": "2024-01-15T09:00:00.000Z"
    }
  ]
}
```

---

### 8. Get User Statistics
**GET** `/api/users/stats`

Retrieves user statistics and analytics.

**Response:**
```json
{
  "message": "User statistics retrieved successfully",
  "stats": {
    "total": 2,
    "recent": 2,
    "withProfileImage": 1,
    "byRole": [
      {
        "role": "user",
        "count": 1
      },
      {
        "role": "admin",
        "count": 1
      }
    ],
    "byStatus": [
      {
        "status": "active",
        "count": 2
      }
    ]
  }
}
```

---

## 🚨 **Error Handling**

### Validation Errors (400 Bad Request)
```json
{
  "error": "Name, email, and password are required fields."
}
```

```json
{
  "error": "Please provide a valid email address."
}
```

### Conflict Error (409)
```json
{
  "error": "Email already exists. Please use a different email address."
}
```

### Not Found Error (404)
```json
{
  "error": "User not found."
}
```

---

## 📱 **Postman Testing Guide**

### 1. Create User
- **Method**: POST
- **URL**: `http://localhost:5000/api/users`
- **Body**: Form-data
  - `name`: John Doe
  - `email`: john.doe@example.com
  - `phone`: +1234567890
  - `password`: securepassword123
  - `role`: user
  - `status`: active
  - `profileImage`: [file upload]

### 2. Get All Users
- **Method**: GET
- **URL**: `http://localhost:5000/api/users`

### 3. Get User by ID
- **Method**: GET
- **URL**: `http://localhost:5000/api/users/1`

### 4. Update User
- **Method**: PUT
- **URL**: `http://localhost:5000/api/users/1`
- **Body**: Form-data
  - `name`: John Smith
  - `role`: staff
  - `profileImage`: [new file upload]

### 5. Delete User
- **Method**: DELETE
- **URL**: `http://localhost:5000/api/users/1`

### 6. Search Users
- **Method**: GET
- **URL**: `http://localhost:5000/api/users/search?q=john&role=user`

### 7. Get Users by Role
- **Method**: GET
- **URL**: `http://localhost:5000/api/users/role/admin`

### 8. Get User Statistics
- **Method**: GET
- **URL**: `http://localhost:5000/api/users/stats`

---

## 🧪 **Testing with cURL**

### Create User
```bash
curl -X POST http://localhost:5000/api/users \
  -F "name=John Doe" \
  -F "email=john.doe@example.com" \
  -F "phone=+1234567890" \
  -F "password=securepassword123" \
  -F "role=user" \
  -F "status=active" \
  -F "profileImage=@/path/to/image.jpg"
```

### Get All Users
```bash
curl http://localhost:5000/api/users
```

### Update User
```bash
curl -X PUT http://localhost:5000/api/users/1 \
  -F "name=John Smith" \
  -F "role=staff" \
  -F "profileImage=@/path/to/newimage.jpg"
```

### Delete User
```bash
curl -X DELETE http://localhost:5000/api/users/1
```

### Search Users
```bash
curl "http://localhost:5000/api/users/search?q=john&role=user"
```

---

## 🔒 **Data Validation**

### Required Fields
- `name`: Cannot be empty
- `email`: Must be valid email format and unique
- `password`: Cannot be empty

### Optional Fields
- `phone`: Can be empty or any string
- `role`: Must be one of: admin, user, staff, manager
- `status`: Must be one of: active, inactive, suspended, pending
- `profile_image`: File upload (image files only)

### Business Rules
- **Unique Email**: Each user must have a unique email address
- **Role Management**: Users can have different roles with different permissions
- **Status Management**: Users can be active, inactive, suspended, or pending
- **Profile Images**: Optional profile image uploads with unique filenames

---

## 📊 **Database Features**

### Table Structure
- `id`: Auto-incrementing primary key
- `name`: User's full name (VARCHAR 100)
- `email`: Unique email address (VARCHAR 255)
- `phone`: Phone number (VARCHAR 20, optional)
- `password`: Hashed password (VARCHAR 255)
- `profile_image`: Profile image filename (VARCHAR 255, optional)
- `role`: User role (ENUM: admin, user, staff, manager)
- `status`: User status (ENUM: active, inactive, suspended, pending)
- `created_at`: Account creation timestamp
- `updated_at`: Last update timestamp

### Indexes
- Primary key on `id`
- Unique index on `email`
- Index on `role` for role-based queries
- Index on `status` for status filtering
- Index on `name` for name searches
- Index on `created_at` for date-based queries

### File Storage
- Profile images are stored in the `profileImage` directory
- Filenames are unique with timestamp and random suffix
- Images are served statically from the server

---

## 🚀 **Next Steps**

1. **Run the SQL script** to create the users table
2. **Ensure the profileImage directory exists** in your project root
3. **Restart your server** to load the updated routes
4. **Test the API** using Postman with the examples above
5. **Create some test users** to verify all operations work
6. **Test profile image uploads** and file serving
7. **Test search and filtering** features
8. **Test user statistics** and analytics

The Users API is now fully upgraded with comprehensive user management capabilities, profile image support, role-based access control, and advanced features like search, filtering, and statistics. 