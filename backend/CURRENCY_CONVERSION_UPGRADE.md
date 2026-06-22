# Currency Conversion Backend Upgrade

## Overview
This upgrade adds support for storing currency conversion data in the database, allowing the system to track both original RWF prices and converted prices for orders and order items.

## Database Migration

### Migration File
`backend/sql/add_currency_conversion_fields.sql`

### Changes to `orders` table:
- `converted_currency` VARCHAR(3) - Currency used for conversion (e.g., USD, EUR)
- `converted_subtotal` DECIMAL(10, 2) - Subtotal in converted currency
- `converted_shipping` DECIMAL(10, 2) - Shipping in converted currency
- `converted_discount` DECIMAL(10, 2) - Discount in converted currency
- `converted_total` DECIMAL(10, 2) - Total in converted currency

### Changes to `order_items` table:
- `converted_currency` VARCHAR(3) - Currency used for conversion
- `converted_unit_price` DECIMAL(10, 2) - Unit price in converted currency
- `converted_total_price` DECIMAL(10, 2) - Total price in converted currency

## Backend Controller Updates

### `backend/controllers/orders.js`

#### 1. `createOrder` function
- **Updated**: Extracts currency conversion data from `cartData` and `selectedCurrency`
- **Stores**: Both RWF prices (always) and converted prices (if currency is not RWF)
- **Fields stored**:
  - Order level: `currency`, `converted_currency`, `converted_subtotal`, `converted_shipping`, `converted_discount`, `converted_total`
  - Item level: `converted_currency`, `converted_unit_price`, `converted_total_price`

#### 2. `getOrderById` function
- **Updated**: SELECT query includes currency conversion fields
- **Returns**: Order with currency conversion data in items

#### 3. `getUserOrders` function
- **Updated**: SELECT query includes currency conversion fields
- **Returns**: All user orders with currency conversion data

#### 4. `getAllOrders` function (Admin)
- **Updated**: SELECT query includes currency conversion fields
- **Returns**: All orders with currency conversion data for admin dashboard

#### 5. `getOrderByIdAdmin` function
- **Updated**: SELECT query includes currency conversion fields
- **Returns**: Order details with currency conversion data for admin

#### 6. `updatePaymentStatus` function
- **Updated**: SELECT query includes currency conversion fields
- **Updated**: Email functions receive `selectedCurrency` parameter

## Email Service Integration

### Updated Email Functions
All email functions now receive `selectedCurrency` parameter:
- `sendOrderConfirmationEmail` - Receives `selectedCurrency` in orderData
- `sendPaidReceiptEmail` - Receives `selectedCurrency` in orderData

The email service (`backend/services/emailService.js`) already handles currency conversion display in email templates.

## Data Flow

### Order Creation Flow:
1. Frontend sends order data with currency conversion information via `prepareCartDataForStorage()`
2. Backend extracts:
   - `selectedCurrency` from request body
   - `converted_currency`, `converted_subtotal`, `converted_shipping`, `converted_discount`, `converted_total` from `cartData`
   - Item-level conversion data from `cartData.items[]`
3. Backend stores:
   - Original RWF prices (always stored)
   - Converted prices (stored if currency is not RWF)
   - Currency code used for conversion

### Order Retrieval Flow:
1. All SELECT queries include currency conversion fields
2. Item parsing includes currency conversion data
3. Response includes both RWF and converted prices

## API Response Structure

### Order Response Example:
```json
{
  "success": true,
  "order": {
    "id": 1,
    "order_number": "GUZE-123456-ABCD",
    "total": 10000.00,
    "currency": "USD",
    "converted_currency": "USD",
    "converted_total": 8.00,
    "subtotal": 10000.00,
    "converted_subtotal": 8.00,
    "shipping": 0.00,
    "converted_shipping": 0.00,
    "items": [
      {
        "id": 1,
        "product_name": "Product Name",
        "price": 10000.00,
        "unit_price": 10000.00,
        "total_price": 10000.00,
        "converted_currency": "USD",
        "converted_price": 8.00,
        "converted_unit_price": 8.00,
        "converted_total": 8.00,
        "converted_total_price": 8.00
      }
    ]
  }
}
```

## Migration Instructions

1. **Run the migration SQL**:
   ```bash
   mysql -u your_username -p your_database < backend/sql/add_currency_conversion_fields.sql
   ```

2. **Restart the backend server** to load the updated controller code

3. **Test order creation** with different currencies to verify data is stored correctly

## Notes

- Original RWF prices are **always** stored, regardless of selected currency
- Converted prices are stored only when currency is not RWF
- Currency conversion fields are nullable to support backward compatibility
- All existing orders without currency conversion data will have `NULL` values for converted fields
- The frontend `CurrencySelector` component handles currency conversion calculations before sending to backend

## Backward Compatibility

- Existing orders without currency conversion data will continue to work
- All currency conversion fields are nullable
- Frontend can check for `converted_currency` to determine if conversion data exists
- If `converted_currency` is `NULL`, the order was created in RWF or before this upgrade

