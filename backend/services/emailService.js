import nodemailer from 'nodemailer';
import crypto from 'crypto';
import fetch from 'node-fetch';

// Email configuration
const emailConfig = {
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER || 'guzekustomz@gmail.com',
    pass: process.env.EMAIL_PASSWORD || 'bsbu fjgt vznx hbhz'
  }
};

// Create transporter
const transporter = nodemailer.createTransport(emailConfig);

// ==================== Currency Conversion Utilities ====================
// Currency data (matching frontend CurrencySelector)
const currencies = [
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'RWF' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KES' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'UGX' },
];

// Fallback exchange rates (used if API fails)
const fallbackRates = {
  RWF: 1,
  USD: 0.0008,
  EUR: 0.00074,
  GBP: 0.00063,
  KES: 0.10,
  UGX: 2.5,
};

// Exchange rate cache
let exchangeRatesCache = null;
let ratesCacheTime = null;
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

// Get exchange rates from API
async function fetchExchangeRates() {
  // Return cached rates if still valid
  if (exchangeRatesCache && ratesCacheTime && (Date.now() - ratesCacheTime) < CACHE_DURATION) {
    return exchangeRatesCache;
  }

  try {
    const apiKey = process.env.EXCHANGE_RATE_API_KEY || '';
    const apiUrl = apiKey 
      ? `https://v6.exchangerate-api.com/v6/${apiKey}/latest/RWF`
      : `https://v6.exchangerate-api.com/v6/latest/RWF`;
    
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.result === 'success' && data.conversion_rates) {
      const rates = data.conversion_rates;
      rates.RWF = 1; // Ensure RWF is always 1
      
      // Filter only the currencies we support
      const filteredRates = {};
      currencies.forEach(currency => {
        if (rates[currency.code] !== undefined) {
          filteredRates[currency.code] = rates[currency.code];
        } else {
          filteredRates[currency.code] = fallbackRates[currency.code] || 1;
        }
      });
      
      // Cache the rates
      exchangeRatesCache = filteredRates;
      ratesCacheTime = Date.now();
      
      return filteredRates;
    } else {
      throw new Error(data['error-type'] || 'Unknown API error');
    }
  } catch (error) {
    console.warn('Failed to fetch exchange rates from API, using fallback:', error.message);
    // Return fallback rates if API fails
    exchangeRatesCache = fallbackRates;
    ratesCacheTime = Date.now();
    return fallbackRates;
  }
}

// Convert amount from RWF to target currency
async function convertCurrency(amountInRWF, currencyCode) {
  if (!currencyCode || currencyCode === 'RWF') {
    return Number(amountInRWF).toFixed(2);
  }

  try {
    const rates = await fetchExchangeRates();
    const rate = rates[currencyCode] || fallbackRates[currencyCode] || 1;
    return (Number(amountInRWF) * rate).toFixed(2);
  } catch (error) {
    console.error('Error converting currency:', error);
    const fallbackRate = fallbackRates[currencyCode] || 1;
    return (Number(amountInRWF) * fallbackRate).toFixed(2);
  }
}

// Format currency amount with symbol
async function formatCurrency(amount, currencyCode) {
  if (!currencyCode || currencyCode === 'RWF') {
    return `${Number(amount).toFixed(2)} RWF`;
  }

  const currencyObj = currencies.find(c => c.code === currencyCode) || currencies[0];
  const convertedAmount = await convertCurrency(amount, currencyCode);
  return `${currencyObj.symbol}${convertedAmount}`;
}

// Format price display for emails (shows both RWF and converted if currency is not RWF)
async function formatPriceForEmail(amount, currencyCode) {
  if (!currencyCode || currencyCode === 'RWF') {
    return `${Number(amount).toLocaleString()} RWF`;
  }

  const converted = await formatCurrency(amount, currencyCode);
  const currencyObj = currencies.find(c => c.code === currencyCode) || currencies[0];
  return `${converted} <span style="color: #666; font-size: 0.9em;">(${Number(amount).toLocaleString()} RWF)</span>`;
}

// Format price display for email items (shows both currencies)
async function formatItemPriceForEmail(price, quantity, currencyCode) {
  const total = Number(price) * Number(quantity);
  if (!currencyCode || currencyCode === 'RWF') {
    return {
      unitPrice: `${Number(price).toLocaleString()} RWF`,
      total: `${total.toLocaleString()} RWF`
    };
  }

  const convertedUnit = await formatCurrency(price, currencyCode);
  const convertedTotal = await formatCurrency(total, currencyCode);
  return {
    unitPrice: `${convertedUnit} <span style="color: #666; font-size: 0.9em;">(${Number(price).toLocaleString()} RWF)</span>`,
    total: `${convertedTotal} <span style="color: #666; font-size: 0.9em;">(${total.toLocaleString()} RWF)</span>`
  };
}
// ==================== End Currency Conversion Utilities ====================

// Generate verification code
export function generateVerificationCode() {
  return crypto.randomInt(100000, 999999).toString();
}

// Send verification email
export async function sendVerificationEmail(email, verificationCode, userName) {
  try {
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: email,
      subject: 'Email Verification - Guze Kustomz',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #333; margin-bottom: 10px;">Welcome to Guze Kustomz</h2>
            <p style="color: #666; font-size: 16px;">Please verify your email address to complete your registration.</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${userName},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              Thank you for registering with us! To complete your registration and activate your account, 
              please use the verification code below:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <div style="background-color: #007bff; color: white; padding: 15px 30px; border-radius: 6px; display: inline-block; font-size: 24px; font-weight: bold; letter-spacing: 3px;">
                ${verificationCode}
              </div>
            </div>
            
            <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
              <strong>Important:</strong>
            </p>
            <ul style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              <li>This code will expire in 10 minutes</li>
              <li>If you didn't request this verification, please ignore this email</li>
              <li>For security reasons, never share this code with anyone</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If you're having trouble with the verification code, you can request a new one from your account settings.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Verification email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending verification email:', error);
    return { success: false, error: error.message };
  }
}

// Send password reset email
export async function sendPasswordResetEmail(email, resetToken, userName) {
  try {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/login?token=${resetToken}`;
    
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: email,
      subject: 'Password Reset Request - Guze Kustomz',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #333; margin-bottom: 10px;">Password Reset Request</h2>
            <p style="color: #666; font-size: 16px;">You requested to reset your password.</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${userName},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              We received a request to reset your password. Click the button below to create a new password:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background-color: #dc3545; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">
                Reset Password
              </a>
            </div>
            
            <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
              <strong>Important:</strong>
            </p>
            <ul style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              <li>This link will expire in 1 hour</li>
              <li>If you didn't request this reset, please ignore this email</li>
              <li>For security reasons, never share this link with anyone</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If the button doesn't work, copy and paste this link into your browser: ${resetUrl}
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return { success: false, error: error.message };
  }
}

// Send password reset verification code email
export async function sendPasswordResetVerificationEmail(email, verificationCode, userName) {
  try {
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: email,
      subject: 'Password Reset Verification Code - Guze Kustomz',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #333; margin-bottom: 10px;">Password Reset Verification</h2>
            <p style="color: #666; font-size: 16px;">Use the verification code below to reset your password.</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${userName},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              You requested to reset your password. Please use the verification code below to proceed:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <div style="background-color: #007bff; color: white; padding: 20px 30px; border-radius: 8px; display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 5px; font-family: 'Courier New', monospace;">
                ${verificationCode}
              </div>
            </div>
            
            <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
              <strong>Important:</strong>
            </p>
            <ul style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              <li>This code will expire in 10 minutes</li>
              <li>If you didn't request this reset, please ignore this email</li>
              <li>For security reasons, never share this code with anyone</li>
              <li>Enter this code in the password reset form to continue</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If you're having trouble with the verification code, you can request a new one from the password reset page.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Password reset verification code email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending password reset verification code email:', error);
    return { success: false, error: error.message };
  }
}

// Send booking confirmation email
export async function sendBookingConfirmationEmail(booking) {
  try {
    const { first_name, last_name, email, service, booking_date, booking_time, number_of_people, notes } = booking;
    
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: email,
      subject: `Booking Confirmation - ${service}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #333; margin-bottom: 10px;">Booking Confirmed! 🎉</h2>
            <p style="color: #666; font-size: 16px;">Your appointment has been successfully booked.</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${first_name} ${last_name},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              Thank you for choosing our services! Your booking has been confirmed. Here are the details:
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #007bff;">
              <h4 style="color: #333; margin-bottom: 15px;">📅 Booking Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Service:</td>
                  <td style="padding: 8px 0; color: #333;">${service}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Date:</td>
                  <td style="padding: 8px 0; color: #333;">${new Date(booking_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Time:</td>
                  <td style="padding: 8px 0; color: #333;">${booking_time}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Number of People:</td>
                  <td style="padding: 8px 0; color: #333;">${number_of_people}</td>
                </tr>
                ${notes ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Notes:</td>
                  <td style="padding: 8px 0; color: #333;">${notes}</td>
                </tr>
                ` : ''}
              </table>
            </div>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #856404; margin: 0; font-weight: bold;">⏰ Reminder</p>
              <p style="color: #856404; margin: 5px 0 0 0;">You will receive a reminder email 1 hour before your appointment.</p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If you need to reschedule or cancel your appointment, please contact us as soon as possible.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Booking confirmation email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending booking confirmation email:', error);
    return { success: false, error: error.message };
  }
}

// Send booking reminder email
export async function sendBookingReminderEmail(booking) {
  try {
    const { first_name, last_name, email, service, booking_date, booking_time, number_of_people, notes } = booking;
    
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: email,
      subject: `Reminder: Your ${service} appointment is coming up!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #ff6b35; margin-bottom: 10px;">⏰ Appointment Reminder</h2>
            <p style="color: #666; font-size: 16px;">Your appointment is coming up soon!</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${first_name} ${last_name},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              This is a friendly reminder about your upcoming appointment. We're looking forward to seeing you!
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #ff6b35;">
              <h4 style="color: #333; margin-bottom: 15px;">📅 Your Appointment</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Service:</td>
                  <td style="padding: 8px 0; color: #333;">${service}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Date:</td>
                  <td style="padding: 8px 0; color: #333;">${new Date(booking_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Time:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; font-size: 18px;">${booking_time}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Number of People:</td>
                  <td style="padding: 8px 0; color: #333;">${number_of_people}</td>
                </tr>
                ${notes ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Notes:</td>
                  <td style="padding: 8px 0; color: #333;">${notes}</td>
                </tr>
                ` : ''}
              </table>
            </div>
            
            <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #0c5460; margin: 0; font-weight: bold;">💡 Important Notes</p>
              <ul style="color: #0c5460; margin: 5px 0 0 0; padding-left: 20px;">
                <li>Please arrive 10 minutes before your scheduled time</li>
                <li>If you need to reschedule, please contact us as soon as possible</li>
                <li>Bring a valid ID for verification</li>
              </ul>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              We're excited to provide you with excellent service!
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Booking reminder email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending booking reminder email:', error);
    return { success: false, error: error.message };
  }
}

// Send order confirmation email
export async function sendOrderConfirmationEmail(orderData) {
  try {
    const {
      orderNumber,
      customerName,
      customerEmail,
      total,
      items,
      shippingAddress,
      selectedCurrency,
      paymentStatus,
    } = orderData;
    const isPaid = paymentStatus === 'paid';
    const paymentNote = isPaid
      ? "We've received your payment and are preparing your items for shipment."
      : 'Your order is placed. Complete payment (mobile money or card) to confirm — you will receive another email once payment is successful.';
    
    // Convert prices for email display (do all async operations first)
    const formattedTotal = await formatPriceForEmail(total, selectedCurrency);
    const currencyObj = selectedCurrency && selectedCurrency !== 'RWF' 
      ? currencies.find(c => c.code === selectedCurrency) 
      : null;
    
    // Format all item prices
    const formattedItems = await Promise.all(items.map(async (item) => {
      const priceInfo = await formatItemPriceForEmail(item.price || item.unit_price || 0, item.quantity || 1, selectedCurrency);
      return {
        name: item.name || item.product_name || 'Product',
        quantity: item.quantity || 1,
        unitPrice: priceInfo.unitPrice,
        total: priceInfo.total
      };
    }));
    
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: customerEmail,
      subject: `Order Confirmation - ${orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #333; margin-bottom: 10px;">Order Confirmed! 🎉</h2>
            <p style="color: #666; font-size: 16px;">Thank you for your purchase!</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${customerName},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              Thank you for your order! ${paymentNote}
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #007bff; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">📦 Order Details</h4>
              <p style="color: #555; margin-bottom: 10px;"><strong>Order Number:</strong> ${orderNumber}</p>
              <p style="color: #555; margin-bottom: 10px;"><strong>Total Amount:</strong> ${formattedTotal}</p>
              <p style="color: #555; margin-bottom: 15px;"><strong>Order Date:</strong> ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>

            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #28a745; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">🛍️ Items Ordered</h4>
              ${formattedItems.map(item => `
                <div style="border-bottom: 1px solid #eee; padding: 10px 0;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <p style="margin: 0; font-weight: bold; color: #333;">${item.name}</p>
                      <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Qty: ${item.quantity} × <span style="font-weight: 500;">${item.unitPrice}</span></p>
                    </div>
                    <div style="font-weight: bold; color: #333;">${item.total}</div>
                  </div>
                </div>
              `).join('')}
            </div>

            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #ffc107;">
              <h4 style="color: #333; margin-bottom: 15px;">📍 Shipping Address</h4>
              <p style="color: #555; margin: 5px 0;">${shippingAddress.address}</p>
              <p style="color: #555; margin: 5px 0;">${shippingAddress.city}, ${shippingAddress.state}</p>
              <p style="color: #555; margin: 5px 0;">${shippingAddress.country} ${shippingAddress.postalCode}</p>
            </div>
            
            <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #0c5460; margin: 0; font-weight: bold;">📧 What's Next?</p>
              <ul style="color: #0c5460; margin: 5px 0 0 0; padding-left: 20px;">
                <li>We'll send you a shipping confirmation once your order is dispatched</li>
                <li>You can track your order using the order number: ${orderNumber}</li>
                <li>View prices in your preferred currency on our website using the currency selector</li>
                <li>If you have any questions, please contact our support team</li>
              </ul>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              Thank you for choosing Guze Kustomz!
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Order confirmation email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending order confirmation email:', error);
    return { success: false, error: error.message };
  }
}

// Send invoice email
export async function sendInvoiceEmail(orderData) {
  try {
    const { 
      orderNumber, 
      customerName, 
      customerEmail, 
      total, 
      currency = 'RWF',
      items, 
      shippingAddress, 
      selectedCurrency,
      converted_total,
      converted_subtotal,
      converted_shipping
    } = orderData;
    
    // Format total amount - use stored converted_total if available, otherwise convert
    let formattedTotal;
    if (selectedCurrency && selectedCurrency !== 'RWF' && converted_total) {
      const currencyObj = currencies.find(c => c.code === selectedCurrency) || currencies[0];
      formattedTotal = `${currencyObj.symbol}${Number(converted_total).toFixed(2)} <span style="color: #666; font-size: 0.9em;">(${Number(total).toLocaleString()} RWF)</span>`;
    } else {
      formattedTotal = await formatPriceForEmail(total, selectedCurrency);
    }
    
    // Format all item prices - use stored converted prices if available
    const formattedItems = await Promise.all(items.map(async (item) => {
      const itemPrice = item.price || item.unit_price || 0;
      const itemQuantity = item.quantity || 1;
      const itemTotal = itemPrice * itemQuantity;
      
      let unitPrice, totalPrice;
      
      // Use stored converted prices if available
      if (selectedCurrency && selectedCurrency !== 'RWF' && item.converted_unit_price && item.converted_total_price) {
        const currencyObj = currencies.find(c => c.code === selectedCurrency) || currencies[0];
        unitPrice = `${currencyObj.symbol}${Number(item.converted_unit_price).toFixed(2)} <span style="color: #666; font-size: 0.9em;">(${Number(itemPrice).toLocaleString()} RWF)</span>`;
        totalPrice = `${currencyObj.symbol}${Number(item.converted_total_price).toFixed(2)} <span style="color: #666; font-size: 0.9em;">(${Number(itemTotal).toLocaleString()} RWF)</span>`;
      } else {
        // Convert on the fly if no stored conversion
        const priceInfo = await formatItemPriceForEmail(itemPrice, itemQuantity, selectedCurrency);
        unitPrice = priceInfo.unitPrice;
        totalPrice = priceInfo.total;
      }
      
      return {
        name: item.name || item.product_name || 'Product',
        quantity: itemQuantity,
        unitPrice: unitPrice,
        total: totalPrice
      };
    }));
    
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: customerEmail,
      subject: `Invoice - Order ${orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #333; margin-bottom: 10px;">Invoice</h2>
            <p style="color: #666; font-size: 16px;">Order Number: ${orderNumber}</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${customerName},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              Please find your invoice attached below for your recent order.
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #007bff; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">📋 Invoice Summary</h4>
              <p style="color: #555; margin-bottom: 10px;"><strong>Invoice Number:</strong> ${orderNumber}</p>
              <p style="color: #555; margin-bottom: 10px;"><strong>Invoice Date:</strong> ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
              <p style="color: #555; margin-bottom: 15px;"><strong>Total Amount:</strong> ${formattedTotal}</p>
            </div>

            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #28a745; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">🛍️ Items</h4>
              ${formattedItems.map(item => `
                <div style="border-bottom: 1px solid #eee; padding: 10px 0;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <p style="margin: 0; font-weight: bold; color: #333;">${item.name}</p>
                      <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Qty: ${item.quantity} × <span style="font-weight: 500;">${item.unitPrice}</span></p>
                    </div>
                    <div style="font-weight: bold; color: #333;">${item.total}</div>
                  </div>
                </div>
              `).join('')}
            </div>

            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #ffc107;">
              <h4 style="color: #333; margin-bottom: 15px;">📍 Billing Address</h4>
              <p style="color: #555; margin: 5px 0;">${shippingAddress.address}</p>
              <p style="color: #555; margin: 5px 0;">${shippingAddress.city}, ${shippingAddress.state}</p>
              <p style="color: #555; margin: 5px 0;">${shippingAddress.country} ${shippingAddress.postalCode}</p>
            </div>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #856404; margin: 0; font-weight: bold;">📄 Important</p>
              <p style="color: #856404; margin: 5px 0 0 0;">Please keep this invoice for your records. You can also download a PDF version from your account. View prices in your preferred currency on our website using the currency selector.</p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              Thank you for your business!
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Invoice email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending invoice email:', error);
    return { success: false, error: error.message };
  }
}

// Send paid receipt email with PAID badge - styled like the invoice image
export async function sendPaidReceiptEmail(orderData) {
  try {
    const { orderNumber, customerName, customerEmail, total, subtotal, shipping, currency, items, shippingAddress, paymentMethod, selectedCurrency } = orderData;
    
    // Convert prices for email display (do all async operations first)
    const formattedTotal = await formatPriceForEmail(total, selectedCurrency);
    const formattedSubtotal = await formatPriceForEmail(subtotal || items.reduce((sum, item) => sum + ((item.price || item.unit_price || 0) * (item.quantity || 1)), 0), selectedCurrency);
    const formattedShipping = shipping > 0 ? await formatPriceForEmail(shipping, selectedCurrency) : 'Free';
    
    // Format all item prices
    const formattedItems = await Promise.all(items.map(async (item) => {
      const itemPrice = item.price || item.unit_price || 0;
      const itemQuantity = item.quantity || 1;
      const priceInfo = await formatItemPriceForEmail(itemPrice, itemQuantity, selectedCurrency);
      return {
        name: item.name || item.product_name || 'Product',
        description: item.description || item.product_description || '',
        material: item.material || '',
        size: item.size || '',
        washable: item.washable !== false,
        quantity: itemQuantity,
        price: priceInfo.unitPrice,
        total: priceInfo.total
      };
    }));
    
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: customerEmail,
      subject: `Payment Confirmed - Receipt for Order ${orderNumber}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Payment Confirmed - Guze Kustomz</title>
          <style>
            @font-face {
              font-family: 'Typodermic';
              src: url('https://fonts.cdnfonts.com/css/typodermic') format('woff2');
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: 'Typodermic', Arial, sans-serif;
              margin: 0;
              padding: 0;
              background-color: #FEF7DD;
              width: 100%;
              min-height: 100vh;
              display: flex;
              justify-content: center;
              align-items: flex-start;
              padding: 20px;
            }
            .email-container {
              max-width: 600px;
              margin: 0 auto;
              background-color: #FEF7DD;
              padding: 20px;
            }
            .email-header {
              text-align: center;
              margin-bottom: 30px;
              padding: 30px;
              background: linear-gradient(135deg, #16a34a, #15803d);
              color: white;
              border-radius: 12px;
              box-shadow: 0 4px 12px rgba(22, 163, 74, 0.3);
            }
            .email-header h1 {
              margin: 0 0 10px 0;
              font-size: 28px;
              font-weight: bold;
            }
            .email-header p {
              margin: 0;
              font-size: 16px;
              opacity: 0.9;
            }
            .receipt-wrapper {
              width: 420px;
              min-height: 760px;
              padding: 0;
              background-color: white;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              border-radius: 12px;
              position: relative;
              overflow: hidden;
              margin: 0 auto;
            }
            .receipt-content {
              padding: 24px;
              font-family: 'Typodermic', Arial, sans-serif;
            }
            .paid-stamp {
              position: absolute;
              top: 16px;
              right: 16px;
              width: 160px;
              height: 80px;
              background: linear-gradient(135deg, #16a34a, #15803d);
              border: 4px solid #166534;
              border-radius: 10px;
              transform: rotate(12deg);
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 
                0 6px 12px rgba(0, 0, 0, 0.4),
                inset 0 2px 0 rgba(255, 255, 255, 0.3),
                inset 0 -2px 0 rgba(0, 0, 0, 0.3);
              filter: drop-shadow(3px 3px 6px rgba(0, 0, 0, 0.4));
              z-index: 10;
            }
            .paid-stamp::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              bottom: 0;
              background: 
                radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.1) 1px, transparent 1px),
                radial-gradient(circle at 80% 80%, rgba(0, 0, 0, 0.1) 1px, transparent 1px),
                radial-gradient(circle at 40% 60%, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
              background-size: 8px 8px, 12px 12px, 6px 6px;
              border-radius: 6px;
            }
            .paid-text {
              color: white;
              font-weight: 900;
              font-size: 18px;
              font-family: 'Typodermic', Arial, sans-serif;
              letter-spacing: 0.2em;
              text-shadow: 
                2px 2px 0 rgba(0, 0, 0, 0.6),
                -1px -1px 0 rgba(0, 0, 0, 0.4);
              position: relative;
              z-index: 1;
            }
            .logo-section {
              display: flex;
              align-items: center;
              justify-content: space-between;
              margin-bottom: 24px;
            }
            .logo {
              height: 56px;
            }
            .section {
              margin-bottom: 24px;
            }
            .section-title {
              font-weight: bold;
              font-size: 16px;
              color: #000000;
              margin-bottom: 4px;
            }
            .section-content {
              color: #000000;
              font-size: 14px;
              line-height: 1.4;
            }
            .items-section {
              margin-bottom: 24px;
            }
            .item-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 8px;
              padding: 4px 0;
            }
            .item-details {
              flex: 1;
            }
            .item-name {
              font-weight: 500;
              font-size: 14px;
              color: #000000;
              margin-bottom: 2px;
            }
            .item-description {
              font-size: 12px;
              color: #000000;
              margin-bottom: 4px;
            }
            .item-properties {
              display: flex;
              gap: 16px;
              font-size: 12px;
              color: #000000;
            }
            .item-quantity {
              text-align: right;
              margin-left: 16px;
            }
            .item-qty {
              font-weight: 600;
              font-size: 14px;
              color: #000000;
            }
            .item-price {
              font-weight: 600;
              font-size: 14px;
              color: #000000;
            }
            .address-section {
              margin-bottom: 24px;
            }
            .address-content {
              font-size: 14px;
              color: #000000;
              line-height: 1.4;
            }
            .order-summary {
              margin-bottom: 16px;
            }
            .summary-row {
              display: flex;
              justify-content: space-between;
              font-size: 12px;
              margin-bottom: 4px;
            }
            .summary-label {
              color: #000000;
            }
            .summary-value {
              color: #000000;
            }
            .total-section {
              background-color: #FEF7DD;
              height: 48px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 8px;
              padding: 0 8px;
            }
            .total-text {
              font-weight: 800;
              font-size: 20px;
              color: black;
            }
            .payment-status-indicator {
              margin-top: 12px;
              padding: 12px;
              text-align: center;
              font-weight: bold;
              font-size: 12px;
              border-radius: 8px;
              background-color: #dcfce7;
              color: #166534;
              border: 1px solid #bbf7d0;
            }
            .payment-status-indicator span {
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 8px;
            }
            .payment-status-dot {
              width: 8px;
              height: 8px;
              border-radius: 50%;
              background-color: #16a34a;
            }
            .thank-you {
              text-align: center;
              font-weight: bold;
              font-size: 16px;
              color: #000000;
              margin-top: 16px;
            }
            .contact {
              text-align: center;
              font-size: 12px;
              color: #000000;
              margin-top: 4px;
            }
            .email-footer {
              text-align: center;
              margin-top: 30px;
              padding: 20px;
              background-color: #f8f9fa;
              border-radius: 8px;
            }
            .email-footer p {
              color: #666;
              margin: 5px 0;
              font-size: 14px;
            }
            .email-footer .highlight {
              color: #16a34a;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="email-container">
            <div class="email-header">
              <h1>🎉 Payment Confirmed!</h1>
              <p>Your payment has been successfully processed. Here's your receipt:</p>
            </div>
            
            <div class="receipt-wrapper">
              <!-- PAID Stamp -->
              <div class="paid-stamp">
                <span class="paid-text">PAID</span>
              </div>
              
              <div class="receipt-content">
                <div class="logo-section">
                  <div style="font-size: 24px; font-weight: bold; color: #333B8A;">Guze</div>
                </div>
                
                <div class="section">
                  <div class="section-title">Receipt to</div>
                  <div class="section-content">
                    ${customerName}<br>
                    ${customerEmail}<br>
                    Order #${orderNumber}
                  </div>
                </div>
                
                <div class="items-section">
                  <div class="section-title">Items</div>
                  ${formattedItems.map(item => `
                    <div class="item-row">
                      <div class="item-details">
                        <div class="item-name">${item.name}</div>
                        ${item.description ? `<div class="item-description">${item.description}</div>` : ''}
                        <div class="item-properties">
                          ${item.material ? `<span>Material: ${item.material}</span>` : ''}
                          ${item.size ? `<span>Size: ${item.size}</span>` : ''}
                          <span>Washable: ${item.washable ? 'Yes' : 'No'}</span>
                        </div>
                      </div>
                      <div class="item-quantity">
                        <div class="item-qty">Qty: ${item.quantity}</div>
                        <div class="item-price">${item.price}</div>
                      </div>
                    </div>
                  `).join('')}
                </div>
                
                <div class="address-section">
                  <div class="section-title">Address</div>
                  <div class="address-content">
                    ${shippingAddress.address}<br>
                    ${shippingAddress.city}, ${shippingAddress.state}<br>
                    ${shippingAddress.country}<br>
                    ${shippingAddress.postalCode}
                  </div>
                </div>
                
                <div class="order-summary">
                  <div class="section-title">Order Summary</div>
                  <div class="summary-row">
                    <span class="summary-label">Subtotal (${items.length} items)</span>
                    <span class="summary-value">${formattedSubtotal}</span>
                  </div>
                  <div class="summary-row">
                    <span class="summary-label">Shipping</span>
                    <span class="summary-value">${formattedShipping}</span>
                  </div>
                </div>
                
                <div class="total-section">
                  <span class="total-text">TOTAL</span>
                  <span class="total-text">${formattedTotal}</span>
                </div>
                
                <div class="payment-status-indicator">
                  <span>
                    <div class="payment-status-dot"></div>
                    Payment Status: PAID
                  </span>
                </div>
                
                <div class="thank-you">
                  THANK YOU FOR SHOPPING WITH US!
                </div>
                
                <div class="contact">
                  For any questions, please contact support@guze.com
                </div>
              </div>
            </div>
            
            <div class="email-footer">
              <p><span class="highlight">Payment Method:</span> ${paymentMethod || 'Card Payment'}</p>
              <p><span class="highlight">Transaction Date:</span> ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
              <p>This receipt confirms that your payment has been processed successfully.</p>
              <p style="margin-top: 10px; font-size: 12px; color: #666;">💱 View prices in your preferred currency on our website using the currency selector in the navigation bar.</p>
              <p style="margin-top: 15px; font-size: 12px; color: #888;">
                © 2024 Guze Kustomz. All rights reserved.
              </p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Paid receipt email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending paid receipt email:', error);
    return { success: false, error: error.message };
  }
}

// Send subscription confirmation email
export async function sendSubscriptionConfirmationEmail(email) {
  try {
    const mailOptions = {
      from: `"Guze Newsletter" <${emailConfig.auth.user}>`,
      to: email,
      subject: 'Welcome to Guze Newsletter! 🎉',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #333; margin-bottom: 10px;">Welcome to Guze Newsletter! 🎉</h2>
            <p style="color: #666; font-size: 16px;">Thank you for subscribing to our newsletter.</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello!</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              Thank you for subscribing to our newsletter! You'll now be the first to know about:
            </p>
            
            <ul style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              <li>✨ New product launches and exclusive collections</li>
              <li>🎯 Special offers and limited-time discounts</li>
              <li>📰 Latest fashion trends and styling tips</li>
              <li>🏆 Customer spotlights and success stories</li>
              <li>🎁 Exclusive subscriber-only content</li>
            </ul>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #856404; margin: 0; font-weight: bold;">🎁 Welcome Gift!</p>
              <p style="color: #856404; margin: 5px 0 0 0;">As a thank you for subscribing, you'll receive a 10% discount code in your next email!</p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If you have any questions or need assistance, feel free to contact our support team.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Send booking status change email to user
export async function sendBookingStatusChangeEmail(booking, oldStatus, newStatus) {
  try {
    const { first_name, last_name, email, service, booking_date, booking_time, number_of_people, notes } = booking;
    
    // Status colors and messages
    const statusInfo = {
      'pending': { color: '#ffc107', icon: '⏳', message: 'Your booking is pending confirmation.' },
      'confirmed': { color: '#28a745', icon: '✅', message: 'Your booking has been confirmed!' },
      'cancelled': { color: '#dc3545', icon: '❌', message: 'Your booking has been cancelled.' },
      'completed': { color: '#007bff', icon: '🎉', message: 'Your booking has been completed!' }
    };
    
    const currentStatusInfo = statusInfo[newStatus] || statusInfo['pending'];
    
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: email,
      subject: `Booking Status Update - ${service}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: ${currentStatusInfo.color}; margin-bottom: 10px;">${currentStatusInfo.icon} Booking Status Changed</h2>
            <p style="color: #666; font-size: 16px;">${currentStatusInfo.message}</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${first_name} ${last_name},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              This is to notify you that the status of your booking has been updated from <strong>${oldStatus || 'pending'}</strong> to <strong>${newStatus}</strong>.
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid ${currentStatusInfo.color}; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">📅 Booking Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Service:</td>
                  <td style="padding: 8px 0; color: #333;">${service}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Date:</td>
                  <td style="padding: 8px 0; color: #333;">${new Date(booking_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Time:</td>
                  <td style="padding: 8px 0; color: #333;">${booking_time}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Number of People:</td>
                  <td style="padding: 8px 0; color: #333;">${number_of_people}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Status:</td>
                  <td style="padding: 8px 0; color: ${currentStatusInfo.color}; font-weight: bold;">${newStatus.toUpperCase()}</td>
                </tr>
                ${notes ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Notes:</td>
                  <td style="padding: 8px 0; color: #333;">${notes}</td>
                </tr>
                ` : ''}
              </table>
            </div>
            
            ${newStatus === 'cancelled' ? `
            <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #721c24; margin: 0; font-weight: bold;">⚠️ Important Information</p>
              <p style="color: #721c24; margin: 5px 0 0 0;">If you believe this cancellation was made in error, please contact us as soon as possible to discuss your options.</p>
            </div>
            ` : ''}
            
            ${newStatus === 'confirmed' ? `
            <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #0c5460; margin: 0; font-weight: bold;">💡 Next Steps</p>
              <ul style="color: #0c5460; margin: 5px 0 0 0; padding-left: 20px;">
                <li>Please arrive 10 minutes before your scheduled time</li>
                <li>Bring a valid ID for verification</li>
                <li>If you need to reschedule, please contact us at least 24 hours in advance</li>
              </ul>
            </div>
            ` : ''}
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If you have any questions or concerns about this status change, please don't hesitate to contact us.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Booking status change email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending booking status change email:', error);
    return { success: false, error: error.message };
  }
}

// Send admin notification email when a new booking is created
export async function sendAdminBookingNotificationEmail(booking) {
  try {
    const { first_name, last_name, email, phone, service, booking_date, booking_time, number_of_people, session, notes } = booking;
    const adminEmail = 'guzekustomz@gmail.com';
    
    const mailOptions = {
      from: `"Guze Booking System" <${emailConfig.auth.user}>`,
      to: adminEmail,
      subject: `New Booking Received - ${service}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px; background: linear-gradient(135deg, #007bff, #0056b3); color: white; padding: 20px; border-radius: 8px;">
            <h2 style="margin: 0 0 10px 0;">🔔 New Booking Alert</h2>
            <p style="margin: 0; opacity: 0.9;">A new booking has been received</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Booking Information</h3>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #007bff; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">👤 Customer Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Name:</td>
                  <td style="padding: 8px 0; color: #333;">${first_name} ${last_name}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Email:</td>
                  <td style="padding: 8px 0; color: #333;"><a href="mailto:${email}">${email}</a></td>
                </tr>
                ${phone ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Phone:</td>
                  <td style="padding: 8px 0; color: #333;"><a href="tel:${phone}">${phone}</a></td>
                </tr>
                ` : ''}
              </table>
            </div>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #28a745; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">📅 Booking Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Service:</td>
                  <td style="padding: 8px 0; color: #333;">${service}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Date:</td>
                  <td style="padding: 8px 0; color: #333;">${new Date(booking_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Time:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; font-size: 16px;">${booking_time}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Number of People:</td>
                  <td style="padding: 8px 0; color: #333;">${number_of_people}</td>
                </tr>
                ${session ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Session:</td>
                  <td style="padding: 8px 0; color: #333;">${session}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Status:</td>
                  <td style="padding: 8px 0; color: #ffc107; font-weight: bold;">PENDING</td>
                </tr>
                ${notes ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Notes:</td>
                  <td style="padding: 8px 0; color: #333;">${notes}</td>
                </tr>
                ` : ''}
              </table>
            </div>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #856404; margin: 0; font-weight: bold;">💡 Action Required</p>
              <p style="color: #856404; margin: 5px 0 0 0;">Please review this booking and update its status in the admin dashboard. A confirmation email has been automatically sent to the customer.</p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              This is an automated notification from the Guze Booking System.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Admin booking notification email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending admin booking notification email:', error);
    return { success: false, error: error.message };
  }
}

// Send admin notification email when a new order is created
export async function sendAdminOrderNotificationEmail(orderData) {
  try {
    const { 
      orderNumber, 
      customerName, 
      customerEmail, 
      customerPhone,
      total, 
      subtotal,
      shipping,
      items, 
      shippingAddress,
      paymentMethod,
      status,
      paymentStatus
    } = orderData;
    const adminEmail = 'guzekustomz@gmail.com';
    
    const mailOptions = {
      from: `"Guze Order System" <${emailConfig.auth.user}>`,
      to: adminEmail,
      subject: `New Order Received - ${orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px; background: linear-gradient(135deg, #007bff, #0056b3); color: white; padding: 20px; border-radius: 8px;">
            <h2 style="margin: 0 0 10px 0;">🛒 New Order Alert</h2>
            <p style="margin: 0; opacity: 0.9;">Order #${orderNumber} has been received</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Order Information</h3>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #007bff; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">👤 Customer Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Name:</td>
                  <td style="padding: 8px 0; color: #333;">${customerName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Email:</td>
                  <td style="padding: 8px 0; color: #333;"><a href="mailto:${customerEmail}">${customerEmail}</a></td>
                </tr>
                ${customerPhone ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Phone:</td>
                  <td style="padding: 8px 0; color: #333;"><a href="tel:${customerPhone}">${customerPhone}</a></td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order Number:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold;">${orderNumber}</td>
                </tr>
              </table>
            </div>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #28a745; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">📦 Order Items</h4>
              ${items && items.length > 0 ? items.map(item => `
                <div style="border-bottom: 1px solid #eee; padding: 10px 0;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <p style="margin: 0; font-weight: bold; color: #333;">${item.name || item.product_name}</p>
                      ${item.description || item.product_description ? `
                      <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">${item.description || item.product_description}</p>
                      ` : ''}
                      <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Qty: ${item.quantity} × ${(item.price || item.unit_price || 0).toLocaleString()} RWF</p>
                      ${item.material ? `<p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Material: ${item.material}</p>` : ''}
                      ${item.size ? `<p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Size: ${item.size}</p>` : ''}
                    </div>
                    <div style="font-weight: bold; color: #333;">${((item.price || item.unit_price || 0) * (item.quantity || 1)).toLocaleString()} RWF</div>
                  </div>
                </div>
              `).join('') : '<p style="color: #666;">No items</p>'}
            </div>

            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #ffc107; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">💰 Order Summary</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Subtotal:</td>
                  <td style="padding: 8px 0; color: #333;">${(subtotal || 0).toLocaleString()} RWF</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Shipping:</td>
                  <td style="padding: 8px 0; color: #333;">${(shipping || 0).toLocaleString()} RWF</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Total:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold; font-size: 18px;">${(total || 0).toLocaleString()} RWF</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Payment Method:</td>
                  <td style="padding: 8px 0; color: #333;">${paymentMethod || 'N/A'}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order Status:</td>
                  <td style="padding: 8px 0; color: #ffc107; font-weight: bold;">${(status || 'pending').toUpperCase()}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Payment Status:</td>
                  <td style="padding: 8px 0; color: #ffc107; font-weight: bold;">${(paymentStatus || 'pending').toUpperCase()}</td>
                </tr>
              </table>
            </div>

            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #17a2b8;">
              <h4 style="color: #333; margin-bottom: 15px;">📍 Shipping Address</h4>
              <p style="color: #555; margin: 5px 0;">${shippingAddress?.address || ''}</p>
              <p style="color: #555; margin: 5px 0;">${shippingAddress?.city || ''}, ${shippingAddress?.state || ''}</p>
              <p style="color: #555; margin: 5px 0;">${shippingAddress?.country || ''} ${shippingAddress?.postalCode || ''}</p>
            </div>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #856404; margin: 0; font-weight: bold;">💡 Action Required</p>
              <p style="color: #856404; margin: 5px 0 0 0;">Please review this order in the admin dashboard and update its status as needed. A confirmation email has been automatically sent to the customer.</p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              This is an automated notification from the Guze Order System.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Admin order notification email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending admin order notification email:', error);
    return { success: false, error: error.message };
  }
}

// Send order status change email to user
export async function sendOrderStatusChangeEmail(orderData, oldStatus, newStatus) {
  try {
    const { 
      orderNumber, 
      customerName, 
      customerEmail, 
      total, 
      currency = 'RWF',
      items, 
      shippingAddress,
      selectedCurrency,
      converted_total,
      converted_subtotal,
      converted_shipping
    } = orderData;
    
    // Format total amount with currency conversion
    const formattedTotal = await formatPriceForEmail(total, selectedCurrency);
    
    // Status colors and messages
    const statusInfo = {
      'pending': { color: '#ffc107', icon: '⏳', message: 'Your order is pending confirmation.' },
      'processing': { color: '#17a2b8', icon: '🔄', message: 'Your order is being processed!' },
      'shipped': { color: '#007bff', icon: '📦', message: 'Your order has been shipped!' },
      'delivered': { color: '#28a745', icon: '✅', message: 'Your order has been delivered!' },
      'cancelled': { color: '#dc3545', icon: '❌', message: 'Your order has been cancelled.' }
    };
    
    const currentStatusInfo = statusInfo[newStatus] || statusInfo['pending'];
    
    const mailOptions = {
      from: `"Guze Store" <${emailConfig.auth.user}>`,
      to: customerEmail,
      subject: `Order Status Update - ${orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: ${currentStatusInfo.color}; margin-bottom: 10px;">${currentStatusInfo.icon} Order Status Changed</h2>
            <p style="color: #666; font-size: 16px;">${currentStatusInfo.message}</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${customerName},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              This is to notify you that the status of your order has been updated from <strong>${oldStatus || 'pending'}</strong> to <strong>${newStatus}</strong>.
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid ${currentStatusInfo.color}; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">📋 Order Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order Number:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold;">${orderNumber}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Status:</td>
                  <td style="padding: 8px 0; color: ${currentStatusInfo.color}; font-weight: bold;">${newStatus.toUpperCase()}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Total Amount:</td>
                  <td style="padding: 8px 0; color: #333;">${formattedTotal}</td>
                </tr>
                ${shippingAddress ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Shipping Address:</td>
                  <td style="padding: 8px 0; color: #333;">
                    ${shippingAddress.address || ''}<br>
                    ${shippingAddress.city || ''}, ${shippingAddress.state || ''}<br>
                    ${shippingAddress.country || ''} ${shippingAddress.postalCode || ''}
                  </td>
                </tr>
                ` : ''}
              </table>
            </div>

            ${items && items.length > 0 ? `
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #28a745; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">🛍️ Order Items</h4>
              ${(await Promise.all(items.map(async (item) => {
                const priceInfo = await formatItemPriceForEmail(item.price || item.unit_price || 0, item.quantity || 1, selectedCurrency);
                return `
                  <div style="border-bottom: 1px solid #eee; padding: 10px 0;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <div>
                        <p style="margin: 0; font-weight: bold; color: #333;">${item.name || item.product_name}</p>
                        <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">Qty: ${item.quantity} × ${priceInfo.unitPrice}</p>
                      </div>
                      <div style="font-weight: bold; color: #333;">${priceInfo.total}</div>
                    </div>
                  </div>
                `;
              }))).join('')}
            </div>
            ` : ''}
            
            ${newStatus === 'cancelled' ? `
            <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #721c24; margin: 0; font-weight: bold;">⚠️ Important Information</p>
              <p style="color: #721c24; margin: 5px 0 0 0;">If you believe this cancellation was made in error, please contact us as soon as possible to discuss your options.</p>
            </div>
            ` : ''}
            
            ${newStatus === 'shipped' ? `
            <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #0c5460; margin: 0; font-weight: bold;">📦 Shipping Information</p>
              <p style="color: #0c5460; margin: 5px 0 0 0;">Your order is on its way! You will receive tracking information soon if available.</p>
            </div>
            ` : ''}
            
            ${newStatus === 'delivered' ? `
            <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #155724; margin: 0; font-weight: bold;">✅ Delivery Confirmed</p>
              <p style="color: #155724; margin: 5px 0 0 0;">Your order has been delivered. We hope you enjoy your purchase! If you have any questions or concerns, please don't hesitate to contact us.</p>
            </div>
            ` : ''}
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If you have any questions or concerns about this status change, please don't hesitate to contact us.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Store. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Order status change email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending order status change email:', error);
    return { success: false, error: error.message };
  }
}

// Send payment status change email to user
export async function sendPaymentStatusChangeEmail(orderData, oldPaymentStatus, newPaymentStatus) {
  try {
    const { 
      orderNumber, 
      customerName, 
      customerEmail, 
      total,
      currency = 'RWF',
      selectedCurrency,
      converted_total
    } = orderData;
    
    // Format total amount with currency conversion
    const formattedTotal = await formatPriceForEmail(total, selectedCurrency);
    
    // Payment status colors and messages
    const paymentStatusInfo = {
      'pending': { color: '#ffc107', icon: '⏳', message: 'Your payment is pending.' },
      'paid': { color: '#28a745', icon: '✅', message: 'Your payment has been confirmed!' },
      'failed': { color: '#dc3545', icon: '❌', message: 'Your payment has failed.' },
      'refunded': { color: '#6c757d', icon: '↩️', message: 'Your payment has been refunded.' }
    };
    
    const currentStatusInfo = paymentStatusInfo[newPaymentStatus] || paymentStatusInfo['pending'];
    
    const mailOptions = {
      from: `"Guze Store" <${emailConfig.auth.user}>`,
      to: customerEmail,
      subject: `Payment Status Update - Order ${orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: ${currentStatusInfo.color}; margin-bottom: 10px;">${currentStatusInfo.icon} Payment Status Changed</h2>
            <p style="color: #666; font-size: 16px;">${currentStatusInfo.message}</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${customerName},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              This is to notify you that the payment status of your order has been updated from <strong>${oldPaymentStatus || 'pending'}</strong> to <strong>${newPaymentStatus}</strong>.
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid ${currentStatusInfo.color}; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">💳 Payment Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order Number:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold;">${orderNumber}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Payment Status:</td>
                  <td style="padding: 8px 0; color: ${currentStatusInfo.color}; font-weight: bold;">${newPaymentStatus.toUpperCase()}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Amount:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold;">${formattedTotal}</td>
                </tr>
              </table>
            </div>
            
            ${newPaymentStatus === 'paid' ? `
            <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #155724; margin: 0; font-weight: bold;">✅ Payment Confirmed</p>
              <p style="color: #155724; margin: 5px 0 0 0;">Thank you for your payment! Your order will now be processed and shipped to you as soon as possible.</p>
            </div>
            ` : ''}
            
            ${newPaymentStatus === 'failed' ? `
            <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #721c24; margin: 0; font-weight: bold;">⚠️ Payment Failed</p>
              <p style="color: #721c24; margin: 5px 0 0 0;">Your payment could not be processed. Please contact us to resolve this issue or try a different payment method.</p>
            </div>
            ` : ''}
            
            ${newPaymentStatus === 'refunded' ? `
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #856404; margin: 0; font-weight: bold;">↩️ Payment Refunded</p>
              <p style="color: #856404; margin: 5px 0 0 0;">Your payment has been refunded. The refund should appear in your account within 5-10 business days. If you have any questions, please contact us.</p>
            </div>
            ` : ''}
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If you have any questions or concerns about this payment status change, please don't hesitate to contact us.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Store. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Payment status change email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending payment status change email:', error);
    return { success: false, error: error.message };
  }
}

// Send custom order status change email to customer
export async function sendCustomOrderStatusChangeEmail(orderData, oldStatus, newStatus) {
  try {
    const { 
      id,
      names, 
      email, 
      phone,
      idea,
      status,
      created_at
    } = orderData;
    
    // Status colors and messages for custom orders
    const statusInfo = {
      'pending': { color: '#ffc107', icon: '⏳', message: 'Your custom order is pending review.' },
      'reviewing': { color: '#17a2b8', icon: '👀', message: 'Your custom order is being reviewed!' },
      'in_progress': { color: '#007bff', icon: '🔄', message: 'Your custom order is in progress!' },
      'completed': { color: '#28a745', icon: '✅', message: 'Your custom order has been completed!' },
      'cancelled': { color: '#dc3545', icon: '❌', message: 'Your custom order has been cancelled.' }
    };
    
    const currentStatusInfo = statusInfo[newStatus] || statusInfo['pending'];
    const oldStatusInfo = statusInfo[oldStatus] || { message: oldStatus || 'pending' };
    
    const formattedDate = new Date(created_at).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: email,
      subject: `Custom Order Status Update - Order #${id}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: ${currentStatusInfo.color}; margin-bottom: 10px;">${currentStatusInfo.icon} Custom Order Status Updated</h2>
            <p style="color: #666; font-size: 16px;">${currentStatusInfo.message}</p>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hello ${names},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              This is to notify you that the status of your custom order has been updated from <strong style="color: ${oldStatusInfo.color || '#666'};">${(oldStatus || 'pending').replace('_', ' ').toUpperCase()}</strong> to <strong style="color: ${currentStatusInfo.color};">${newStatus.replace('_', ' ').toUpperCase()}</strong>.
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid ${currentStatusInfo.color}; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">📋 Custom Order Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order ID:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold;">#${id}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Status:</td>
                  <td style="padding: 8px 0; color: ${currentStatusInfo.color}; font-weight: bold;">${newStatus.replace('_', ' ').toUpperCase()}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order Date:</td>
                  <td style="padding: 8px 0; color: #333;">${formattedDate}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Customer Name:</td>
                  <td style="padding: 8px 0; color: #333;">${names}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Email:</td>
                  <td style="padding: 8px 0; color: #333;">${email}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Phone:</td>
                  <td style="padding: 8px 0; color: #333;">${phone}</td>
                </tr>
              </table>
            </div>
            
            ${idea ? `
            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #6c757d; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">💡 Your Custom Idea</h4>
              <p style="color: #555; line-height: 1.6; white-space: pre-wrap;">${idea}</p>
            </div>
            ` : ''}
            
            <div style="background-color: ${currentStatusInfo.color === '#28a745' ? '#d4edda' : currentStatusInfo.color === '#dc3545' ? '#f8d7da' : '#d1ecf1'}; 
                      border: 1px solid ${currentStatusInfo.color === '#28a745' ? '#c3e6cb' : currentStatusInfo.color === '#dc3545' ? '#f5c6cb' : '#bee5eb'}; 
                      padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: ${currentStatusInfo.color === '#28a745' ? '#155724' : currentStatusInfo.color === '#dc3545' ? '#721c24' : '#0c5460'}; margin: 0; font-weight: bold;">📧 What's Next?</p>
              <ul style="color: ${currentStatusInfo.color === '#28a745' ? '#155724' : currentStatusInfo.color === '#dc3545' ? '#721c24' : '#0c5460'}; margin: 5px 0 0 0; padding-left: 20px;">
                ${newStatus === 'reviewing' ? '<li>Our team is carefully reviewing your custom order request</li><li>We will contact you soon with any questions or updates</li>' : ''}
                ${newStatus === 'in_progress' ? '<li>Your custom design is now being created!</li><li>We will keep you updated on the progress</li><li>Expected completion time will be communicated soon</li>' : ''}
                ${newStatus === 'completed' ? '<li>Your custom order is ready!</li><li>We will contact you regarding pickup or delivery arrangements</li><li>Thank you for choosing Guze Kustomz!</li>' : ''}
                ${newStatus === 'cancelled' ? '<li>If you have any questions about this cancellation, please contact our support team</li><li>We apologize for any inconvenience</li>' : ''}
                ${newStatus === 'pending' ? '<li>Your order is pending review</li><li>We will process it as soon as possible</li>' : ''}
              </ul>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              If you have any questions about your custom order, please don't hesitate to contact us.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              Thank you for choosing Guze Kustomz!
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Custom order status change email sent to ${email} for order #${id}:`, info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending custom order status change email:', error);
    return { success: false, error: error.message };
  }
}

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'guzekustomz@gmail.com';

// Send custom order confirmation email
export async function sendCustomOrderConfirmationEmail(orderData) {
  try {
    const {
      id,
      names,
      email,
      phone,
      idea,
      status,
      created_at
    } = orderData;

    const formattedDate = new Date(created_at || Date.now()).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: email,
      subject: `Custom Order Confirmation - Order #${id}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 25px;">
            <h2 style="color: #333; margin-bottom: 10px;">🎨 Custom Order Received</h2>
            <p style="color: #666;">Thank you for trusting Guze Kustomz with your design!</p>
          </div>

          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Hi ${names},</h3>
            <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
              We’ve received your custom order request. Our artists are reviewing your idea and will reach out soon if we need more details.
            </p>
            <p style="color: #555; line-height: 1.6; margin-bottom: 0;">
              <strong>Order ID:</strong> #${id}<br/>
              <strong>Status:</strong> ${status?.replace('_', ' ').toUpperCase()}<br/>
              <strong>Submitted:</strong> ${formattedDate}
            </p>
          </div>

          ${idea ? `
          <div style="background-color: #fff; padding: 20px; border-radius: 6px; border-left: 4px solid #333; margin-bottom: 20px;">
            <h4 style="color: #333; margin-bottom: 10px;">💡 Your Idea</h4>
            <p style="color: #555; line-height: 1.6; white-space: pre-wrap;">${idea}</p>
          </div>
          ` : ''}

          <div style="background-color: #e8f5e9; border: 1px solid #c8e6c9; padding: 15px; border-radius: 6px;">
            <p style="color: #2e7d32; margin: 0; font-weight: bold;">What happens next?</p>
            <ul style="color: #2e7d32; margin: 8px 0 0 18px;">
              <li>Our team reviews your request.</li>
              <li>We’ll contact you if we need clarification.</li>
              <li>Once approved, we’ll update you when the work begins.</li>
            </ul>
          </div>

          <div style="text-align: center; margin-top: 30px; padding-top: 15px; border-top: 1px solid #eee;">
            <p style="color: #888; font-size: 14px;">Need help? Reply to this email or contact us anytime.</p>
            <p style="color: #888; font-size: 13px; margin-top: 8px;">© ${new Date().getFullYear()} Guze Kustomz</p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Custom order confirmation email sent to ${email} for order #${id}:`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending custom order confirmation email:', error);
    return { success: false, error: error.message };
  }
}

// Send custom order admin notification email
export async function sendCustomOrderAdminNotificationEmail(orderData) {
  try {
    const {
      id,
      names,
      email,
      phone,
      idea,
      created_at,
      images = []
    } = orderData;

    const formattedDate = new Date(created_at || Date.now()).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const imageList = Array.isArray(images) && images.length
      ? images.map((img) => `
          <li style="margin-bottom: 8px;">
            <a href="https://backend.guzekustomz.com/customOrderImage/${img.filename}" style="color: #007bff;">
              ${img.original_filename || img.filename}
            </a>
          </li>`).join('')
      : '<li>No images provided</li>';

    const mailOptions = {
      from: `"Guze Kustomz" <${emailConfig.auth.user}>`,
      to: ADMIN_EMAIL,
      subject: `New Custom Order Received - #${id}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #333; margin: 0;">New Custom Order Received</h2>
            <p style="color: #666; margin: 5px 0;">Order ID: #${id}</p>
          </div>

          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 12px;">Customer Details</h3>
            <p style="color: #555; line-height: 1.6; margin: 0;">
              <strong>Name:</strong> ${names}<br/>
              <strong>Email:</strong> ${email}<br/>
              <strong>Phone:</strong> ${phone}<br/>
              <strong>Submitted:</strong> ${formattedDate}
            </p>
          </div>

          <div style="background-color: #fff; padding: 20px; border-radius: 6px; border-left: 4px solid #2196f3; margin-bottom: 20px;">
            <h4 style="color: #333; margin-bottom: 10px;">Customer Idea / Notes</h4>
            <p style="color: #555; line-height: 1.6; white-space: pre-wrap;">${idea || 'No additional notes provided.'}</p>
          </div>

          <div style="background-color: #fff; padding: 20px; border-radius: 6px; border-left: 4px solid #9c27b0;">
            <h4 style="color: #333; margin-bottom: 10px;">Reference Images</h4>
            <ul style="color: #555; margin: 0; padding-left: 18px;">
              ${imageList}
            </ul>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Custom order admin notification email sent for order #${id}:`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending custom order admin notification email:', error);
    return { success: false, error: error.message };
  }
}

// Test email configuration
export async function testEmailConfiguration() {
  try {
    await transporter.verify();
    console.log('✅ Email configuration is valid');
    return { success: true };
  } catch (error) {
    console.error('❌ Email configuration error:', error);
    return { success: false, error: error.message };
  }
}
