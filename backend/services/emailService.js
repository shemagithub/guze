import nodemailer from 'nodemailer';
import crypto from 'crypto';
import fetch from 'node-fetch';
import {
  ADMIN_EMAIL as CONFIG_ADMIN_EMAIL,
  ADMIN_LOGIN_VERIFY_EMAIL as CONFIG_ADMIN_LOGIN_VERIFY_EMAIL,
  assertMailCredentials,
  buildDeliverableMailOptions,
  getMailFromHeader,
  getSmtpConfig,
  MAIL_FROM,
} from './mailConfig.js';
import * as mailConfig from './mailConfig.js';
import { generateReceiptPdf, generateCustomOrderReceiptPdf } from './receiptPdfService.js';

let smtpTransporter = null;

function getTransporter() {
  assertMailCredentials();
  if (!smtpTransporter) {
    smtpTransporter = nodemailer.createTransport(getSmtpConfig());
  }
  return smtpTransporter;
}

/** Always send with inbox-friendly headers (From alignment, text+html, Message-ID). */
async function deliverMail(mailOptions) {
  return getTransporter().sendMail(buildDeliverableMailOptions(mailOptions));
}

function mailFrom(displayName = 'Guze Kustomz') {
  return getMailFromHeader('Guze Kustomz');
}

/** Company notification inbox for orders, bookings, etc. */
function adminNotifyTo() {
  if (typeof mailConfig.getAdminNotificationEmails === 'function') {
    return mailConfig.getAdminNotificationEmails();
  }
  return CONFIG_ADMIN_EMAIL || 'guzekustomz@gmail.com';
}

// ==================== Currency Conversion Utilities ====================
// Currency data (matching frontend CurrencySelector)
const currencies = [
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'RWF' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KES' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'UGX' },
];

/** Fixed Google rate: 1 CAD = 1049.46 RWF → CAD per 1 RWF */
const CAD_PER_RWF = 1 / 1049.46;

// Fallback exchange rates — target currency per 1 RWF
const fallbackRates = {
  RWF: 1,
  USD: 0.00071,
  CAD: CAD_PER_RWF,
  EUR: 0.00065,
  GBP: 0.00056,
  KES: 0.094,
  UGX: 2.85,
};

const MAJOR_FX_CODES = ['USD', 'CAD', 'EUR', 'GBP'];

function isPlausibleRate(code, rate) {
  const n = Number(rate);
  if (!Number.isFinite(n) || n <= 0) return false;
  if (MAJOR_FX_CODES.includes(code)) return n > 0 && n < 0.05;
  if (code === 'KES') return n > 0.01 && n < 0.5;
  if (code === 'UGX') return n > 0.5 && n < 10;
  return n > 0;
}

function sanitizeRwfRate(code, rate) {
  let n = Number(rate);
  if (!Number.isFinite(n) || n <= 0) return fallbackRates[code] ?? null;
  if (MAJOR_FX_CODES.includes(code) && n >= 1) n = 1 / n;
  if (!isPlausibleRate(code, n)) return fallbackRates[code] ?? null;
  return n;
}

function buildRatesFromUsdBase(usdRates) {
  const rwfPerUsd = Number(usdRates?.RWF);
  if (!rwfPerUsd || rwfPerUsd <= 0) return { ...fallbackRates };

  const result = { RWF: 1 };
  currencies.forEach(({ code }) => {
    if (code === 'RWF') return;
    const foreignPerUsd = Number(usdRates[code]);
    if (!foreignPerUsd || foreignPerUsd <= 0) {
      result[code] = fallbackRates[code];
      return;
    }
    const rate = foreignPerUsd / rwfPerUsd;
    result[code] = sanitizeRwfRate(code, rate) ?? fallbackRates[code];
  });
  result.CAD = CAD_PER_RWF;
  return result;
}

function resolveRate(currencyCode, rates) {
  if (currencyCode === 'RWF') return 1;
  // Pin CAD to the configured Google rate (1 CAD = 1049.46 RWF)
  if (currencyCode === 'CAD') return CAD_PER_RWF;
  const sanitized = sanitizeRwfRate(currencyCode, rates?.[currencyCode]);
  return sanitized ?? fallbackRates[currencyCode] ?? null;
}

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
    if (!apiKey) {
      throw new Error('Exchange rate API key missing');
    }
    const apiUrl = `https://v6.exchangerate-api.com/v6/${apiKey}/latest/USD`;
    
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.result === 'success' && data.conversion_rates) {
      const filteredRates = buildRatesFromUsdBase(data.conversion_rates);
      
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
    return String(Math.round(Number(amountInRWF)));
  }

  try {
    const rates = await fetchExchangeRates();
    const rate = resolveRate(currencyCode, rates);
    if (!rate) {
      return String(Math.round(Number(amountInRWF) * (fallbackRates[currencyCode] || 0)));
    }
    return String(Math.round(Number(amountInRWF) * rate));
  } catch (error) {
    console.error('Error converting currency:', error);
    const fallbackRate = fallbackRates[currencyCode] || 0;
    return String(Math.round(Number(amountInRWF) * fallbackRate));
  }
}

// Format currency amount with symbol
async function formatCurrency(amount, currencyCode) {
  if (!currencyCode || currencyCode === 'RWF') {
    return `${Math.round(Number(amount)).toLocaleString('en-US')} RWF`;
  }

  const currencyObj = currencies.find(c => c.code === currencyCode) || currencies[0];
  const convertedAmount = await convertCurrency(amount, currencyCode);
  return `${currencyObj.symbol}${Number(convertedAmount).toLocaleString('en-US')}`;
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

// Plain-text price formatting for PDF attachments
async function formatPlainPriceForEmail(amount, currencyCode) {
  if (!currencyCode || currencyCode === 'RWF') {
    return `${Number(amount).toLocaleString()} RWF`;
  }

  const converted = await formatCurrency(amount, currencyCode);
  return `${converted} (${Number(amount).toLocaleString()} RWF)`;
}

async function formatPlainItemPriceForEmail(price, quantity, currencyCode) {
  const total = Number(price) * Number(quantity);
  if (!currencyCode || currencyCode === 'RWF') {
    return {
      unitPrice: `${Number(price).toLocaleString()} RWF`,
      lineTotal: `${total.toLocaleString()} RWF`,
    };
  }

  const convertedUnit = await formatCurrency(price, currencyCode);
  const convertedTotal = await formatCurrency(total, currencyCode);
  return {
    unitPrice: `${convertedUnit} (${Number(price).toLocaleString()} RWF)`,
    lineTotal: `${convertedTotal} (${total.toLocaleString()} RWF)`,
  };
}
// ==================== End Currency Conversion Utilities ====================

// Generate verification code
export function generateVerificationCode() {
  return crypto.randomInt(100000, 999999).toString();
}

export function getAdminLoginVerifyEmail() {
  return CONFIG_ADMIN_LOGIN_VERIFY_EMAIL;
}

export async function sendAdminLoginVerificationEmail(
  verificationCode,
  adminEmail,
  adminName = 'Admin'
) {
  try {
    const mailOptions = {
      from: mailFrom(),
      to: CONFIG_ADMIN_LOGIN_VERIFY_EMAIL,
      subject: 'Admin login verification - Guze Kustomz',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h2 style="color: #2c2c6c; margin-bottom: 8px;">Admin login verification</h2>
            <p style="color: #666; font-size: 15px;">Someone is trying to sign in to the Guze admin panel.</p>
          </div>

          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <p style="color: #555; margin: 0 0 8px;"><strong>Account:</strong> ${adminName || 'Admin'}</p>
            <p style="color: #555; margin: 0 0 20px;"><strong>Email:</strong> ${adminEmail}</p>

            <p style="color: #555; line-height: 1.6; margin-bottom: 16px;">
              If this was you, enter this verification code in the admin panel to continue:
            </p>

            <div style="text-align: center; margin: 24px 0;">
              <div style="background-color: #2c2c6c; color: white; padding: 14px 28px; border-radius: 8px; display: inline-block; font-size: 28px; font-weight: bold; letter-spacing: 4px;">
                ${verificationCode}
              </div>
            </div>

            <p style="color: #555; line-height: 1.6; margin: 0;">
              This code expires in 10 minutes. If you did not attempt to log in, ignore this email.
            </p>
          </div>
        </div>
      `,
    };

    const info = await deliverMail(mailOptions);
    console.log('Admin login verification email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending admin login verification email:', error);
    return { success: false, error: error.message };
  }
}

// Send verification email
export async function sendVerificationEmail(email, verificationCode, userName) {
  try {
    const mailOptions = {
      from: mailFrom(),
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom(),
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom(),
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom(),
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom(),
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom(),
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom(),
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

    const info = await deliverMail(mailOptions);
    console.log('Invoice email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending invoice email:', error);
    return { success: false, error: error.message };
  }
}

// Send paid receipt email with PDF attachment
export async function sendPaidReceiptEmail(orderData) {
  try {
    const { orderNumber, customerName, customerEmail, customerPhone, total, subtotal, shipping, items, shippingAddress, paymentMethod, selectedCurrency } = orderData;

    const computedSubtotal = subtotal || items.reduce(
      (sum, item) => sum + ((item.price || item.unit_price || 0) * (item.quantity || 1)),
      0
    );

    const formattedTotalPlain = await formatPlainPriceForEmail(total, selectedCurrency);
    const formattedSubtotalPlain = await formatPlainPriceForEmail(computedSubtotal, selectedCurrency);
    const formattedShippingPlain = shipping > 0
      ? await formatPlainPriceForEmail(shipping, selectedCurrency)
      : 'Free';

    const formattedItems = await Promise.all(items.map(async (item) => {
      const itemPrice = item.price || item.unit_price || 0;
      const itemQuantity = item.quantity || 1;
      const priceInfo = await formatPlainItemPriceForEmail(itemPrice, itemQuantity, selectedCurrency);
      return {
        name: item.name || item.product_name || 'Product',
        description: item.description || item.product_description || '',
        material: item.material || '',
        size: item.size || '',
        washable: item.washable !== false,
        quantity: itemQuantity,
        unitPrice: priceInfo.unitPrice,
        lineTotal: priceInfo.lineTotal,
      };
    }));

    const transactionDate = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const pdfBuffer = await generateReceiptPdf({
      orderNumber,
      customerName,
      customerEmail,
      customerPhone,
      items: formattedItems,
      shippingAddress,
      formattedSubtotal: formattedSubtotalPlain,
      formattedShipping: formattedShippingPlain,
      formattedTotal: formattedTotalPlain,
      paymentMethod: paymentMethod || 'Card Payment',
      transactionDate,
      shipping,
    });

    const itemsDescriptionHtml = formattedItems.map((item) => `
      <li style="margin-bottom: 12px;">
        <strong>${item.name}</strong> &times; ${item.quantity} — ${item.lineTotal}
        ${item.description ? `<br><span style="color: #555; font-size: 14px;">${item.description}</span>` : ''}
      </li>
    `).join('');

    const safeOrderNumber = String(orderNumber).replace(/[^\w-]/g, '_');
    const pdfFilename = `Receipt-${safeOrderNumber}.pdf`;

    const mailOptions = {
      from: mailFrom(),
      to: customerEmail,
      subject: `Payment Confirmed - Receipt for Order ${orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #333;">
          <div style="text-align: center; margin-bottom: 24px; padding: 24px; background: linear-gradient(135deg, #16a34a, #15803d); color: white; border-radius: 12px;">
            <h1 style="margin: 0 0 8px 0; font-size: 24px;">Payment Confirmed</h1>
            <p style="margin: 0; opacity: 0.95;">Your payment has been successfully processed.</p>
          </div>

          <p>Dear ${customerName},</p>
          <p>Thank you for your purchase. Your payment for <strong>Order #${orderNumber}</strong> has been received and confirmed.</p>

          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h2 style="margin: 0 0 12px 0; font-size: 16px; color: #333B8A;">Order Description</h2>
            <ul style="margin: 0; padding-left: 20px; line-height: 1.6;">
              ${itemsDescriptionHtml}
            </ul>
            <p style="margin: 16px 0 8px 0;"><strong>Subtotal:</strong> ${formattedSubtotalPlain}</p>
            <p style="margin: 0 0 8px 0;"><strong>Shipping:</strong> ${formattedShippingPlain}</p>
            <p style="margin: 0; font-size: 18px;"><strong>Total Paid:</strong> ${formattedTotalPlain}</p>
          </div>

          <p>Your full receipt is attached as a <strong>PDF file</strong> (${pdfFilename}). Please save it for your records.</p>

          <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #eee; font-size: 14px; color: #666;">
            <p style="margin: 4px 0;"><strong>Payment Method:</strong> ${paymentMethod || 'Card Payment'}</p>
            <p style="margin: 4px 0;"><strong>Transaction Date:</strong> ${transactionDate}</p>
            <p style="margin: 12px 0 0 0;">Questions? Contact us at <a href="mailto:support@guzekustomz.com">support@guzekustomz.com</a></p>
            <p style="margin: 16px 0 0 0; font-size: 12px; color: #888;">© ${new Date().getFullYear()} Guze Kustomz. All rights reserved.</p>
          </div>
        </div>
      `,
      attachments: [
        {
          filename: pdfFilename,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    };

    const info = await deliverMail(mailOptions);
    console.log('Paid receipt email sent with PDF attachment:', info.messageId);
    return { success: true, messageId: info.messageId };

  } catch (error) {
    console.error('Error sending paid receipt email:', error);
    return { success: false, error: error.message };
  }
}

/** Invite someone (with or without an account) to leave a public review via secure link. */
export async function sendReviewInviteEmail({
  to,
  recipientName = 'there',
  personalMessage = '',
  inviteUrl,
  expiresAt,
  productTitle,
}) {
  const name = String(recipientName || 'there').trim() || 'there';
  const safeName = name.replace(/</g, '').replace(/>/g, '');
  const expiresLabel = expiresAt
    ? new Date(expiresAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;
  const topic = productTitle
    ? `your experience with <strong>${String(productTitle).replace(/</g, '').replace(/>/g, '')}</strong>`
    : 'your experience with GUZE Kustomz';
  const note = String(personalMessage || '')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .trim();

  const mailOptions = {
    from: mailFrom('GUZE Kustomz'),
    to,
    subject: 'You’re invited to share a GUZE review',
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #FEF7DD; border-radius: 12px;">
        <div style="background: #ffffff; border-radius: 12px; padding: 28px; border: 1px solid #E8DFC8;">
          <p style="margin: 0 0 8px; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #333B8A;">GUZE Kustomz</p>
          <h1 style="margin: 0 0 16px; font-size: 22px; color: #2c2c6c;">We’d love your feedback</h1>
          <p style="margin: 0 0 14px; color: #444; line-height: 1.6;">
            Hi ${safeName},
          </p>
          <p style="margin: 0 0 14px; color: #444; line-height: 1.6;">
            You’ve been invited to leave a short review about ${topic}. No account is required — just open the link and fill the form.
          </p>
          ${
            note
              ? `<div style="margin: 0 0 18px; padding: 14px 16px; background: #FEF7DD; border-left: 3px solid #FFA500; border-radius: 6px;">
                   <p style="margin: 0; color: #2c2c6c; font-size: 14px; line-height: 1.5;">${note}</p>
                 </div>`
              : ''
          }
          <div style="text-align: center; margin: 28px 0;">
            <a href="${inviteUrl}"
               style="display: inline-block; background: #2c2c6c; color: #fff; text-decoration: none; font-weight: 700; padding: 14px 28px; border-radius: 999px;">
              Write your review
            </a>
          </div>
          <p style="margin: 0 0 8px; color: #666; font-size: 13px; line-height: 1.5; word-break: break-all;">
            Or paste this link in your browser:<br/>
            <a href="${inviteUrl}" style="color: #333B8A;">${inviteUrl}</a>
          </p>
          ${
            expiresLabel
              ? `<p style="margin: 16px 0 0; color: #888; font-size: 12px;">This invite expires on ${expiresLabel}.</p>`
              : ''
          }
        </div>
        <p style="text-align: center; margin: 18px 0 0; color: #888; font-size: 12px;">
          © ${new Date().getFullYear()} GUZE Kustomz · <a href="https://guzekustomz.com" style="color: #333B8A;">guzekustomz.com</a>
        </p>
      </div>
    `,
  };

  await deliverMail(mailOptions);
  return { success: true };
}

// Send subscription confirmation email
export async function sendSubscriptionConfirmationEmail(email) {
  try {
    const mailOptions = {
      from: mailFrom('Guze Newsletter'),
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom(),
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

    const info = await deliverMail(mailOptions);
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
    
    const mailOptions = {
      from: mailFrom(),
      to: adminNotifyTo(),
      subject: `New booking — ${service}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px; background: #2c2c6c; color: white; padding: 20px; border-radius: 8px;">
            <h2 style="margin: 0 0 10px 0;">New booking received</h2>
            <p style="margin: 0; opacity: 0.9;">Guze Kustomz notification</p>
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

    const info = await deliverMail(mailOptions);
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
    
    const mailOptions = {
      from: mailFrom(),
      to: adminNotifyTo(),
      subject: `New order — ${orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px; background: #2c2c6c; color: white; padding: 20px; border-radius: 8px;">
            <h2 style="margin: 0 0 10px 0;">New order received</h2>
            <p style="margin: 0; opacity: 0.9;">Order #${orderNumber}</p>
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom('Guze Store'),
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

    const info = await deliverMail(mailOptions);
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
      from: mailFrom('Guze Store'),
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

    const info = await deliverMail(mailOptions);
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
      'awaiting_payment': { color: '#fd7e14', icon: '💳', message: 'Your quote is ready — please pay to start production.' },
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
      from: mailFrom(),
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
                ${newStatus === 'awaiting_payment' ? '<li>Your custom order quote is ready</li><li>Log in to your profile and pay the quoted amount to start production</li><li>Visit <a href="https://guzekustomz.com/profile">your profile</a> → Custom Orders</li>' : ''}
                ${newStatus === 'in_progress' ? '<li>Payment received — your custom design is now being created!</li><li>Track live progress in your Profile → Custom Orders</li><li>Your estimated completion date is shown in your profile and on your receipt</li>' : ''}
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

    const info = await deliverMail(mailOptions);
    console.log(`Custom order status change email sent to ${email} for order #${id}:`, info.messageId);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('Error sending custom order status change email:', error);
    return { success: false, error: error.message };
  }
}



// Send custom order confirmation email
export async function sendCustomOrderConfirmationEmail(orderData) {
  try {
    const {
      id,
      names,
      email,
      phone,
      idea,
      shoe_option,
      status,
      created_at
    } = orderData;

    const shoeLabel =
      shoe_option === 'own'
        ? 'Customer’s own shoes (photo submitted)'
        : 'GUZE company shoes (we provide the pair)';

    const formattedDate = new Date(created_at || Date.now()).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const mailOptions = {
      from: mailFrom(),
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
              <strong>Shoes:</strong> ${shoeLabel}<br/>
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

    const info = await deliverMail(mailOptions);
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
      shoe_option,
      shoe_image_filename,
      shoe_image_original_filename,
      created_at,
      images = []
    } = orderData;

    const shoeLabel =
      shoe_option === 'own'
        ? 'Customer’s own shoes (photo submitted)'
        : 'GUZE company shoes (we provide the pair)';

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
      from: mailFrom(),
      to: adminNotifyTo(),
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
              <strong>Shoes:</strong> ${shoeLabel}<br/>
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

          ${
            shoe_option === 'own' && shoe_image_filename
              ? `<div style="background-color: #fff; padding: 20px; border-radius: 6px; border-left: 4px solid #ff9800; margin-top: 20px;">
            <h4 style="color: #333; margin-bottom: 10px;">Customer Shoe Photo</h4>
            <p style="margin: 0;">
              <a href="https://backend.guzekustomz.com/customOrderImage/${shoe_image_filename}" style="color: #007bff;">
                ${shoe_image_original_filename || shoe_image_filename}
              </a>
            </p>
          </div>`
              : ''
          }
        </div>
      `
    };

    const info = await deliverMail(mailOptions);
    console.log(`Custom order admin notification email sent for order #${id}:`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending custom order admin notification email:', error);
    return { success: false, error: error.message };
  }
}

// Send admin notification email when a return request is submitted
export async function sendReturnRequestAdminNotification(returnData) {
  try {
    const {
      id,
      order_id,
      order_item_id = null,
      reason,
      details = null,
      user_name,
      user_email,
      order_number = null,
      created_at
    } = returnData;

    const formattedDate = new Date(created_at || Date.now()).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const mailOptions = {
      from: mailFrom(),
      to: adminNotifyTo(),
      subject: `New return request — ${order_number ? `Order ${order_number}` : `Return #${id}`}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px; background: #2c2c6c; color: white; padding: 20px; border-radius: 8px;">
            <h2 style="margin: 0 0 10px 0;">New return request</h2>
            <p style="margin: 0; opacity: 0.9;">Return request #${id}</p>
          </div>

          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Return Information</h3>

            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #007bff; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">👤 Customer Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Name:</td>
                  <td style="padding: 8px 0; color: #333;">${user_name || 'N/A'}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Email:</td>
                  <td style="padding: 8px 0; color: #333;">${user_email ? `<a href="mailto:${user_email}">${user_email}</a>` : 'N/A'}</td>
                </tr>
              </table>
            </div>

            <div style="background-color: white; padding: 20px; border-radius: 6px; border-left: 4px solid #28a745; margin-bottom: 20px;">
              <h4 style="color: #333; margin-bottom: 15px;">📦 Return Details</h4>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Return ID:</td>
                  <td style="padding: 8px 0; color: #333; font-weight: bold;">#${id}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order ID:</td>
                  <td style="padding: 8px 0; color: #333;">${order_id}</td>
                </tr>
                ${order_number ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order Number:</td>
                  <td style="padding: 8px 0; color: #333;">${order_number}</td>
                </tr>
                ` : ''}
                ${order_item_id ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Order Item ID:</td>
                  <td style="padding: 8px 0; color: #333;">${order_item_id}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Reason:</td>
                  <td style="padding: 8px 0; color: #333;">${reason}</td>
                </tr>
                ${details ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Details:</td>
                  <td style="padding: 8px 0; color: #333; white-space: pre-wrap;">${details}</td>
                </tr>
                ` : ''}
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Submitted:</td>
                  <td style="padding: 8px 0; color: #333;">${formattedDate}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #555;">Status:</td>
                  <td style="padding: 8px 0; color: #ffc107; font-weight: bold;">REQUESTED</td>
                </tr>
              </table>
            </div>

            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #856404; margin: 0; font-weight: bold;">💡 Action Required</p>
              <p style="color: #856404; margin: 5px 0 0 0;">Please review this return request in the admin dashboard and update its status.</p>
            </div>
          </div>

          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p style="color: #888; font-size: 14px;">
              This is an automated notification from the Guze Returns System.
            </p>
            <p style="color: #888; font-size: 14px; margin-top: 10px;">
              © 2024 Guze Kustomz. All rights reserved.
            </p>
          </div>
        </div>
      `
    };

    const info = await deliverMail(mailOptions);
    console.log(`Admin return notification email sent for return #${id}:`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending admin return notification email:', error);
    return { success: false, error: error.message };
  }
}

function formatCustomOrderMoney(amount, currency = 'RWF') {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '—';
  if (String(currency).toUpperCase() === 'RWF') {
    return `${Math.round(value).toLocaleString()} RWF`;
  }
  return `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

/** Email customer when admin sends a quote — includes amount, how to pay, and profile link. */
export async function sendCustomOrderQuoteEmail(orderData) {
  try {
    const {
      id,
      names,
      email,
      quoted_price,
      currency,
      estimated_completion_date,
      quote_message,
      idea,
    } = orderData;

    const profileUrl = 'https://guzekustomz.com/profile';
    const payUrl = `https://guzekustomz.com/custom-order/pay/${id}`;
    const amountLabel = formatCustomOrderMoney(quoted_price, currency);
    const eta = estimated_completion_date
      ? new Date(estimated_completion_date).toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : null;

    const mailOptions = {
      from: mailFrom(),
      to: email,
      subject: `Your Custom Order Quote — Pay ${amountLabel} | Order #${id}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <h2 style="color: #333B8A; text-align: center;">Your custom order has been accepted</h2>
          <p style="color: #555;">Hello ${names},</p>
          <p style="color: #555; line-height: 1.6;">
            Great news — we have reviewed your request and prepared your quote.
            Pay the amount below to confirm your order and start the design process.
          </p>
          <div style="background: #FEF7DD; border-left: 4px solid #FFA500; padding: 16px; margin: 20px 0; border-radius: 6px;">
            <p style="margin: 0 0 8px; color: #333;"><strong>Custom Order #${id}</strong></p>
            <p style="margin: 0 0 8px; font-size: 22px; color: #333B8A; font-weight: bold;">Amount due: ${amountLabel}</p>
            ${eta ? `<p style="margin: 0 0 8px; color: #555;">Estimated design completion: <strong>${eta}</strong></p>` : ''}
            ${idea ? `<p style="margin: 8px 0 0; color: #666; font-size: 14px;"><strong>Your brief:</strong> ${String(idea).slice(0, 200)}${String(idea).length > 200 ? '…' : ''}</p>` : ''}
          </div>
          ${quote_message ? `<p style="color: #555; white-space: pre-wrap; background: #f8f9fa; padding: 12px; border-radius: 6px;"><strong>Message from GUZE:</strong><br>${quote_message}</p>` : ''}
          <div style="background: #eef2ff; padding: 16px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0 0 10px; font-weight: bold; color: #333B8A;">How to pay</p>
            <ol style="margin: 0; padding-left: 20px; color: #555; line-height: 1.8;">
              <li>Click <strong>Pay now</strong> below (or open your profile → Custom Orders)</li>
              <li>Choose <strong>MTN / Airtel Mobile Money</strong> or <strong>Visa / Mastercard</strong></li>
              <li>Complete payment — you will receive a <strong>PDF receipt</strong> by email</li>
              <li>Track design progress in your profile until completion</li>
            </ol>
          </div>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${payUrl}" style="display: inline-block; background: #FFA500; color: #fff; padding: 14px 28px; border-radius: 999px; text-decoration: none; font-weight: bold;">Pay ${amountLabel} now</a>
          </div>
          <p style="color: #666; font-size: 14px; text-align: center;">
            Profile: <a href="${profileUrl}">guzekustomz.com/profile</a> → <strong>Custom Orders</strong>
          </p>
          <p style="color: #888; font-size: 12px; text-align: center; margin-top: 16px;">
            Questions? Email <a href="mailto:support@guzekustomz.com">support@guzekustomz.com</a>
          </p>
        </div>
      `,
    };

    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending custom order quote email:', error);
    return { success: false, error: error.message };
  }
}

export async function buildCustomOrderReceiptAttachment(orderData, paymentMethod = 'Online Payment') {
  const {
    id,
    names,
    email,
    phone,
    idea,
    quoted_price,
    currency,
    paid_at,
    estimated_completion_date,
    quote_message,
  } = orderData;

  const formattedAmount = formatCustomOrderMoney(quoted_price, currency);
  const transactionDate = paid_at
    ? new Date(paid_at).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  const estimatedCompletion = estimated_completion_date
    ? new Date(estimated_completion_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  const pdfBuffer = await generateCustomOrderReceiptPdf({
    orderId: id,
    customerName: names,
    customerEmail: email,
    customerPhone: phone,
    idea,
    formattedAmount,
    currency: currency || 'RWF',
    paymentMethod,
    transactionDate,
    estimatedCompletion,
    quoteMessage: quote_message,
  });

  const pdfFilename = `Receipt-CO-${id}.pdf`;
  return { pdfBuffer, pdfFilename, formattedAmount, transactionDate, paymentMethod };
}

/** Email customer when payment is received — includes PDF receipt attachment. */
export async function sendCustomOrderPaymentReceivedEmail(orderData, { manual = false, paymentMethod } = {}) {
  try {
    const { id, names, email, estimated_completion_date, idea } = orderData;
    const resolvedMethod =
      paymentMethod || (manual ? 'Manual / Bank / Cash' : 'Online Payment');

    const { pdfBuffer, pdfFilename, formattedAmount, transactionDate } =
      await buildCustomOrderReceiptAttachment(orderData, resolvedMethod);

    const eta = estimated_completion_date
      ? new Date(estimated_completion_date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : null;

    const profileUrl = 'https://guzekustomz.com/profile';

    const mailOptions = {
      from: mailFrom(),
      to: email,
      subject: `Payment Confirmed — Receipt for Custom Order #${id}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #333;">
          <div style="text-align: center; margin-bottom: 24px; padding: 24px; background: linear-gradient(135deg, #16a34a, #15803d); color: white; border-radius: 12px;">
            <h1 style="margin: 0 0 8px 0; font-size: 24px;">Payment Confirmed</h1>
            <p style="margin: 0; opacity: 0.95;">Your custom order payment was successful.</p>
          </div>
          <p>Dear ${names},</p>
          <p>
            Thank you! We received <strong>${formattedAmount}</strong> for <strong>Custom Order #${id}</strong>.
            ${manual ? 'Our team recorded your payment.' : 'Your online payment was processed successfully.'}
          </p>
          <p>Your order is now <strong style="color: #333B8A;">In Progress</strong> — our design team has started working on your custom piece.</p>
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0 0 8px;"><strong>Amount paid:</strong> ${formattedAmount}</p>
            <p style="margin: 0 0 8px;"><strong>Payment method:</strong> ${resolvedMethod}</p>
            <p style="margin: 0 0 8px;"><strong>Payment date:</strong> ${transactionDate}</p>
            ${eta ? `<p style="margin: 0;"><strong>Estimated completion:</strong> ${eta}</p>` : ''}
            ${idea ? `<p style="margin: 12px 0 0; color: #555; font-size: 14px;"><strong>Your brief:</strong> ${String(idea).slice(0, 180)}${String(idea).length > 180 ? '…' : ''}</p>` : ''}
          </div>
          <p>Your full receipt is attached as a <strong>PDF file</strong> (${pdfFilename}). Please save it for your records.</p>
          <p style="text-align: center; margin: 24px 0;">
            <a href="${profileUrl}" style="display: inline-block; background: #333B8A; color: #fff; padding: 12px 24px; border-radius: 999px; text-decoration: none; font-weight: bold;">Track order progress</a>
          </p>
          <p style="font-size: 14px; color: #666; text-align: center;">
            Profile → Custom Orders to see live progress updates.
          </p>
        </div>
      `,
      attachments: [
        {
          filename: pdfFilename,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    };

    const info = await deliverMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending custom order payment email:', error);
    return { success: false, error: error.message };
  }
}

// Test email configuration
export async function testEmailConfiguration() {
  try {
    await getTransporter().verify();
    console.log('✅ Email configuration is valid');
    return { success: true };
  } catch (error) {
    console.error('❌ Email configuration error:', error);
    return { success: false, error: error.message };
  }
}
