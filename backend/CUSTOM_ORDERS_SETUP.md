# Custom Orders Backend Setup

## Overview
This document describes the backend implementation for the Custom Orders feature.

## Database Tables

### SQL Schema

Run the following SQL to create the required tables:

```sql
-- Create custom_orders table
CREATE TABLE IF NOT EXISTS custom_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  names VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  idea TEXT NULL,
  status ENUM('pending', 'reviewing', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Foreign key constraint (optional, allows NULL for guest orders)
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  
  -- Indexes
  INDEX idx_user_id (user_id),
  INDEX idx_email (email),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Create custom_order_images table
CREATE TABLE IF NOT EXISTS custom_order_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  custom_order_id INT NOT NULL,
  image_filename VARCHAR(255) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign key constraint
  FOREIGN KEY (custom_order_id) REFERENCES custom_orders(id) ON DELETE CASCADE,
  
  -- Indexes
  INDEX idx_custom_order_id (custom_order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## API Endpoints

### POST /api/custom-orders
Create a new custom order.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body:
  - `names` (string, required): Customer name
  - `email` (string, required): Customer email
  - `phone` (string, required): Customer phone
  - `idea` (string, optional): Customer idea/notes
  - `images` (file[], optional): Reference images (max 10, 10MB each)

**Response:**
```json
{
  "success": true,
  "message": "Custom order created successfully",
  "order": {
    "id": 1,
    "user_id": null,
    "names": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "idea": "I want a custom design...",
    "status": "pending",
    "created_at": "2024-01-01T00:00:00.000Z",
    "updated_at": "2024-01-01T00:00:00.000Z",
    "images": [
      {
        "id": 1,
        "filename": "1234567890-image.jpg",
        "original_filename": "reference.jpg"
      }
    ]
  }
}
```

### GET /api/custom-orders
Get all custom orders.

**Request:**
- Method: GET
- Headers: Authorization (optional, Bearer token)
- Query: None

**Response:**
- If authenticated as admin: Returns all orders
- If authenticated as user: Returns only user's orders
- If not authenticated: Returns empty array

### GET /api/custom-orders/:id
Get a specific custom order by ID.

**Request:**
- Method: GET
- Headers: Authorization (optional, Bearer token)
- Params: `id` (order ID)

**Response:**
- Admin: Can access any order
- User: Can only access their own orders
- Guest: Can only access orders without user_id

### PUT /api/custom-orders/:id/status
Update custom order status (Admin only).

**Request:**
- Method: PUT
- Headers: Authorization (required, Bearer token with admin role)
- Params: `id` (order ID)
- Body:
  ```json
  {
    "status": "reviewing" // One of: pending, reviewing, in_progress, completed, cancelled
  }
  ```

### DELETE /api/custom-orders/:id
Delete a custom order.

**Request:**
- Method: DELETE
- Headers: Authorization (required, Bearer token)
- Params: `id` (order ID)

**Response:**
- Admin: Can delete any order
- User: Can only delete their own orders

## File Structure

```
backend/
├── controllers/
│   └── customOrders.js      # Controller with CRUD operations
├── routes/
│   └── customOrders.js      # Route definitions with multer setup
├── sql/
│   └── create_custom_orders_tables.sql  # SQL schema
└── customOrderImage/        # Directory for uploaded images (auto-created)
```

## Image Storage

- Images are stored in the `customOrderImage/` directory
- Maximum file size: 10MB per image
- Maximum images per order: 10
- Supported formats: All image types (validated by mimetype)
- Images are automatically deleted when an order is deleted

## Status Flow

1. **pending** - Initial status when order is created
2. **reviewing** - Order is being reviewed by admin
3. **in_progress** - Order is being worked on
4. **completed** - Order is completed
5. **cancelled** - Order is cancelled

## Notes

- Orders can be created by both authenticated users and guests
- Guest orders have `user_id` set to NULL
- Images are linked to orders via foreign key with CASCADE delete
- The backend automatically creates the `customOrderImage` directory on startup
- Tables are automatically created on server startup if they don't exist

