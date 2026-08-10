import { pool } from '../index.js';
import nodemailer from 'nodemailer';
import {
  ADMIN_EMAIL,
  getMailFromHeader,
  getSmtpConfig,
} from '../services/mailConfig.js';
import * as mailConfig from '../services/mailConfig.js';

function adminNotifyTo() {
  if (typeof mailConfig.getAdminNotificationEmails === 'function') {
    return mailConfig.getAdminNotificationEmails();
  }
  const company = 'guzekustomz@gmail.com';
  const admin = ADMIN_EMAIL || 'support@guzekustomz.com';
  return [...new Set([admin, company].map((e) => String(e).trim().toLowerCase()).filter(Boolean))].join(', ');
}

async function sendContactEmail(to, subject, html) {
  try {
    const transporter = nodemailer.createTransport(getSmtpConfig());
    const from = getMailFromHeader();

    await transporter.sendMail({ from, to, subject, html });
  } catch (err) {
    console.error('Error sending contact email:', err.message);
  }
}

export async function createContact(req, res) {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      notes
    } = req.body;

    // Validation
    if (!first_name || !last_name || !email) {
      return res.status(400).json({ 
        error: 'First name, last name, and email are required fields.' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Please provide a valid email address.' 
      });
    }

    // Create new contact (allow duplicate emails)
    let result;
    let newContact;
    try {
      [result] = await pool.query(
      'INSERT INTO contacts (first_name, last_name, email, phone, notes) VALUES (?, ?, ?, ?, ?)',
      [first_name, last_name, email, phone, notes]
    );

    // Get the created contact
      [newContact] = await pool.query(
        'SELECT * FROM contacts WHERE id = ?',
        [result.insertId]
      );
    } catch (insertErr) {
      // Handle database constraint errors (duplicate entry)
      const errMsg = insertErr.message || '';
      const errCode = insertErr.code || '';
      const errNo = insertErr.errno || 0;
      
      // Check for duplicate entry errors (MySQL error 1062 or ER_DUP_ENTRY)
      const isDuplicateError = errCode === 'ER_DUP_ENTRY' || 
                               errNo === 1062 || 
                               errMsg.includes('Duplicate entry') ||
                               errMsg.includes('UNIQUE constraint');
      
      if (isDuplicateError) {
        console.error('⚠️ Database UNIQUE constraint detected. Attempting to remove it...');
        console.error('Error details:', { code: errCode, errno: errNo, message: errMsg });
        
        // Try to drop the constraint and retry
        try {
          await pool.query('ALTER TABLE contacts DROP INDEX uniq_contact_email');
          console.log('✅ Successfully dropped unique constraint, retrying insert...');
          
          // Retry the insert
          [result] = await pool.query(
            'INSERT INTO contacts (first_name, last_name, email, phone, notes) VALUES (?, ?, ?, ?, ?)',
            [first_name, last_name, email, phone, notes]
          );
          [newContact] = await pool.query(
      'SELECT * FROM contacts WHERE id = ?',
      [result.insertId]
    );
          console.log('✅ Contact created successfully after removing constraint');
        } catch (retryErr) {
          console.error('❌ Failed to drop constraint or retry insert:', retryErr.message);
          // Re-throw with a more user-friendly message
          throw new Error('Unable to create contact. Please contact support if this issue persists.');
        }
      } else {
        // Not a duplicate error, re-throw
        throw insertErr;
      }
    }

    // Fire-and-forget: send confirmation email
    const fullName = `${first_name} ${last_name}`.trim();
    const subject = 'Thank you for contacting Guze Creatives!';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; line-height: 1.6; color: #333;">
        <div style="text-align: center; margin-bottom: 30px; background: linear-gradient(135deg, #FFA500, #ffc133); padding: 20px; border-radius: 10px;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Guze Creatives</h1>
          <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Creative Solutions & Design Excellence</p>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 25px; border-radius: 8px; margin-bottom: 25px;">
          <h2 style="color: #2c2c6c; margin-bottom: 15px;">Hi ${fullName || 'there'},</h2>
          <p style="color: #555; font-size: 16px; margin-bottom: 20px;">
            Thank you for reaching out to Guze Creatives! We've received your message and truly appreciate you taking the time to contact us.
          </p>
          
          <div style="background-color: white; padding: 20px; border-radius: 6px; margin: 20px 0;">
            <h3 style="color: #2c2c6c; margin-bottom: 15px;">Your Message Details:</h3>
            <ul style="color: #555; list-style: none; padding: 0;">
              <li style="margin-bottom: 8px;"><strong>Name:</strong> ${fullName || '-'}</li>
              <li style="margin-bottom: 8px;"><strong>Email:</strong> ${email}</li>
              <li style="margin-bottom: 8px;"><strong>Phone:</strong> ${phone || 'Not provided'}</li>
            </ul>
            ${notes ? `<div style="margin-top: 15px;"><strong>Your Message:</strong><br/><div style="background-color: #f0f0f0; padding: 10px; border-radius: 4px; margin-top: 5px;">${String(notes).replace(/</g,'&lt;')}</div></div>` : ''}
          </div>
        </div>

        <div style="background-color: #2c2c6c; color: white; padding: 25px; border-radius: 8px; margin-bottom: 25px;">
          <h3 style="color: white; margin-bottom: 20px; text-align: center;">About Guze Creatives</h3>
          <p style="color: #e0e0e0; margin-bottom: 15px;">
            We are a creative design company specializing in innovative solutions, branding, and digital experiences. 
            Our team is passionate about bringing your vision to life through exceptional design and creative excellence.
          </p>
          <p style="color: #e0e0e0; margin-bottom: 0;">
            We'll review your message carefully and get back to you within 24 hours. We look forward to working with you!
          </p>
        </div>

        <div style="background-color: #f8f9fa; padding: 25px; border-radius: 8px; margin-bottom: 25px;">
          <h3 style="color: #2c2c6c; margin-bottom: 20px; text-align: center;">Our Contact Information</h3>
          <div style="display: flex; flex-wrap: wrap; gap: 20px; justify-content: center;">
            <div style="text-align: center; flex: 1; min-width: 150px;">
              <h4 style="color: #FFA500; margin-bottom: 8px;">📧 Email</h4>
              <p style="color: #555; margin: 0;">guzecreatives@gmail.com</p>
            </div>
            <div style="text-align: center; flex: 1; min-width: 150px;">
              <h4 style="color: #FFA500; margin-bottom: 8px;">📱 Phone</h4>
              <p style="color: #555; margin: 0;">+250 794 522 647</p>
            </div>
            <div style="text-align: center; flex: 1; min-width: 150px;">
              <h4 style="color: #FFA500; margin-bottom: 8px;">📍 Address</h4>
              <p style="color: #555; margin: 0;">Kigali, Rwanda</p>
            </div>
          </div>
        </div>

        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 2px solid #FFA500;">
          <p style="color: #666; font-size: 14px; margin-bottom: 10px;">
            Thank you for choosing Guze Creatives. We're excited to help bring your creative vision to life!
          </p>
          <p style="color: #888; font-size: 12px; margin: 0;">
            © 2024 Guze Creatives. All rights reserved.
          </p>
        </div>
      </div>
    `;
    
    console.log(`📧 Sending contact confirmation email to: ${email}`);
    sendContactEmail(email, subject, html).then(() => {
      console.log(`✅ Contact confirmation email sent successfully to: ${email}`);
    }).catch((err) => {
      console.error(`❌ Failed to send contact confirmation email to ${email}:`, err.message);
    });

    // Also notify company inboxes (support + guzekustomz@gmail.com)
    const adminSubject = `New Contact Message — ${fullName || email}`;
    const adminHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
        <h2 style="color: #2c2c6c; margin-top: 0;">New contact form submission</h2>
        <p><strong>Name:</strong> ${fullName || '-'}</p>
        <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
        <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
        ${notes ? `<p><strong>Message:</strong></p><div style="background:#f5f5f5;padding:12px;border-radius:6px;white-space:pre-wrap;">${String(notes).replace(/</g,'&lt;')}</div>` : '<p><em>No message body</em></p>'}
      </div>
    `;
    const adminTo = adminNotifyTo();
    sendContactEmail(adminTo, adminSubject, adminHtml).then(() => {
      console.log(`✅ Contact admin notification sent to: ${adminTo}`);
    }).catch((err) => {
      console.error(`❌ Failed to send contact admin notification:`, err.message);
    });

    res.status(201).json({
      message: 'Contact created successfully',
      contact: newContact[0]
    });

  } catch (err) {
    console.error('Error creating contact:', err);
    console.error('Error details:', {
      code: err.code,
      errno: err.errno,
      message: err.message,
      sqlMessage: err.sqlMessage
    });
    
    // Never return 409 for createContact - allow duplicate emails
    // If it's a duplicate entry error that wasn't caught, provide helpful message
    const errMsg = err.message || '';
    if (errMsg.includes('Duplicate entry') || errMsg.includes('UNIQUE constraint')) {
      console.error('⚠️ UNIQUE constraint still exists in database. Please run migration or restart server.');
      res.status(500).json({ 
        error: 'Database constraint error. Please contact support or try again after server restart.' 
      });
    } else {
    res.status(500).json({ error: 'Failed to create contact.' });
    }
  }
}

export async function getContacts(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM contacts ORDER BY created_at DESC'
    );
    
    res.json({
      message: 'Contacts retrieved successfully',
      count: rows.length,
      contacts: rows
    });
  } catch (err) {
    console.error('Error fetching contacts:', err);
    res.status(500).json({ error: 'Failed to fetch contacts.' });
  }
}

export async function getContactById(req, res) {
  try {
    const { id } = req.params;
    
    const [rows] = await pool.query(
      'SELECT * FROM contacts WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found.' });
    }
    
    res.json({
      message: 'Contact retrieved successfully',
      contact: rows[0]
    });
  } catch (err) {
    console.error('Error fetching contact by ID:', err);
    res.status(500).json({ error: 'Failed to fetch contact.' });
  }
}

export async function updateContact(req, res) {
  try {
    const { id } = req.params;
    const {
      first_name,
      last_name,
      email,
      phone,
      notes
    } = req.body;

    // Check if contact exists
    const [existingContact] = await pool.query(
      'SELECT * FROM contacts WHERE id = ?',
      [id]
    );

    if (existingContact.length === 0) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    // Validation
    if (!first_name || !last_name || !email) {
      return res.status(400).json({ 
        error: 'First name, last name, and email are required fields.' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Please provide a valid email address.' 
      });
    }

    // Check if email already exists for another contact
    const [emailCheck] = await pool.query(
      'SELECT id FROM contacts WHERE email = ? AND id != ?',
      [email, id]
    );

    if (emailCheck.length > 0) {
      return res.status(409).json({ 
        error: 'A contact with this email already exists.' 
      });
    }

    // Update contact
    const [result] = await pool.query(
      `UPDATE contacts 
       SET first_name = ?, last_name = ?, email = ?, phone = ?, notes = ?
       WHERE id = ?`,
      [first_name, last_name, email, phone, notes, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    // Get the updated contact
    const [updatedContact] = await pool.query(
      'SELECT * FROM contacts WHERE id = ?',
      [id]
    );

    res.json({
      message: 'Contact updated successfully',
      contact: updatedContact[0]
    });

  } catch (err) {
    console.error('Error updating contact:', err);
    res.status(500).json({ error: 'Failed to update contact.' });
  }
}

export async function deleteContact(req, res) {
  try {
    const { id } = req.params;
    
    // Check if contact exists
    const [existingContact] = await pool.query(
      'SELECT * FROM contacts WHERE id = ?',
      [id]
    );

    if (existingContact.length === 0) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    // Delete contact
    const [result] = await pool.query(
      'DELETE FROM contacts WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Contact not found.' });
    }

    res.json({
      message: 'Contact deleted successfully',
      deletedContact: existingContact[0]
    });

  } catch (err) {
    console.error('Error deleting contact:', err);
    res.status(500).json({ error: 'Failed to delete contact.' });
  }
}

// Search contacts by name, email, or phone
export async function searchContacts(req, res) {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query is required.' });
    }

    const searchTerm = `%${q}%`;
    const [rows] = await pool.query(
      `SELECT * FROM contacts 
       WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR phone LIKE ? OR notes LIKE ?
       ORDER BY created_at DESC`,
      [searchTerm, searchTerm, searchTerm, searchTerm, searchTerm]
    );

    res.json({
      message: 'Search completed successfully',
      query: q,
      count: rows.length,
      contacts: rows
    });

  } catch (err) {
    console.error('Error searching contacts:', err);
    res.status(500).json({ error: 'Failed to search contacts.' });
  }
}

// Get contacts by email domain
export async function getContactsByEmailDomain(req, res) {
  try {
    const { domain } = req.params;
    
    if (!domain) {
      return res.status(400).json({ error: 'Email domain is required.' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM contacts WHERE email LIKE ? ORDER BY created_at DESC',
      [`%@${domain}`]
    );

    res.json({
      message: 'Contacts retrieved by domain successfully',
      domain: domain,
      count: rows.length,
      contacts: rows
    });

  } catch (err) {
    console.error('Error fetching contacts by domain:', err);
    res.status(500).json({ error: 'Failed to fetch contacts by domain.' });
  }
}

// Get contact statistics
export async function getContactStats(req, res) {
  try {
    // Total contacts
    const [totalResult] = await pool.query('SELECT COUNT(*) as total FROM contacts');
    
    // Contacts by domain
    const [domainResult] = await pool.query(
      `SELECT 
         SUBSTRING_INDEX(email, '@', -1) as domain,
         COUNT(*) as count
       FROM contacts 
       GROUP BY SUBSTRING_INDEX(email, '@', -1)
       ORDER BY count DESC`
    );

    // Recent contacts (last 7 days)
    const [recentResult] = await pool.query(
      'SELECT COUNT(*) as recent FROM contacts WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'
    );

    res.json({
      message: 'Contact statistics retrieved successfully',
      stats: {
        total: totalResult[0].total,
        recent: recentResult[0].recent,
        byDomain: domainResult
      }
    });

  } catch (err) {
    console.error('Error fetching contact statistics:', err);
    res.status(500).json({ error: 'Failed to fetch contact statistics.' });
  }
} 