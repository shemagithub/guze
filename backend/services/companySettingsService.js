import { pool } from '../index.js';

// Company Settings Service
export class CompanySettingsService {
  // Get all company settings
  static async getAllSettings() {
    try {
      const [rows] = await pool.execute(
        'SELECT id, setting_key, setting_value, setting_type, category, created_at, updated_at FROM company_settings ORDER BY category, setting_key'
      );
      return rows;
    } catch (error) {
      console.error('Error fetching company settings:', error);
      throw error;
    }
  }

  // Get settings by category
  static async getSettingsByCategory(category) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM company_settings WHERE category = ? ORDER BY setting_key',
        [category]
      );
      return rows;
    } catch (error) {
      console.error('Error fetching settings by category:', error);
      throw error;
    }
  }

  // Update a specific setting (upsert)
  static async updateSetting(settingKey, settingValue, category = 'general', settingType = 'text') {
    try {
      const [result] = await pool.execute(
        `INSERT INTO company_settings (setting_key, setting_value, category, setting_type)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), category = VALUES(category), setting_type = VALUES(setting_type), updated_at = CURRENT_TIMESTAMP`,
        [settingKey, settingValue, category, settingType]
      );
      return result.affectedRows > 0 || result.insertId;
    } catch (error) {
      console.error('Error updating setting:', error);
      throw error;
    }
  }

  // Update multiple settings
  static async updateMultipleSettings(settings) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      for (const { key, value } of settings) {
        const policiesKeys = new Set([
          'privacy_content',
          'help_center_faq',
          'terms_of_service',
          'service_agreement',
          'terms_acceptance_of_terms',
          'terms_use_license',
          'terms_user_accounts',
          'terms_prohibited_uses',
          'terms_content_policy',
          'terms_privacy_policy_section',
          'terms_payment_terms',
          'terms_refund_policy',
          'terms_disclaimer',
          'terms_governing_law',
          'terms_changes_to_terms',
          'legal_overview',
          'legal_copyright',
          'legal_trademark',
          'legal_data_protection',
          'legal_limitation_of_liability',
          'legal_indemnification',
          'legal_dispute_resolution'
        ]);
        const basicInfoKeys = new Set([
          'company_name',
          'founded_year',
          'company_description',
          'mission_statement',
          'vision_statement',
          'company_size',
          'company_tagline'
        ]);
        const brandingKeys = new Set([
          'company_logo_url',
          'app_store_url',
          'play_store_url',
        ]);
        let category = 'general';
        if (policiesKeys.has(key)) category = 'policies';
        else if (basicInfoKeys.has(key)) category = 'basic_info';
        else if (brandingKeys.has(key)) category = 'branding';
        const settingType = 'text';
        await connection.execute(
          `INSERT INTO company_settings (setting_key, setting_value, category, setting_type)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), category = VALUES(category), setting_type = VALUES(setting_type), updated_at = CURRENT_TIMESTAMP`,
          [key, value, category, settingType]
        );
      }
      
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      console.error('Error updating multiple settings:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  // Get all contact information
  static async getAllContactInfo() {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM company_contact_info ORDER BY contact_type, is_primary DESC'
      );
      return rows;
    } catch (error) {
      console.error('Error fetching contact info:', error);
      throw error;
    }
  }

  // Update contact information
  static async updateContactInfo(contactType, contactValue, displayName = null) {
    try {
      const [result] = await pool.execute(
        'UPDATE company_contact_info SET contact_value = ?, display_name = ?, updated_at = CURRENT_TIMESTAMP WHERE contact_type = ?',
        [contactValue, displayName, contactType]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating contact info:', error);
      throw error;
    }
  }

  // Get all social media links
  static async getAllSocialMediaLinks() {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM social_media_links WHERE is_active = TRUE ORDER BY sort_order, platform'
      );
      return rows;
    } catch (error) {
      console.error('Error fetching social media links:', error);
      throw error;
    }
  }

  // Update social media link
  static async updateSocialMediaLink(platform, url, username = null, displayName = null) {
    try {
      const [result] = await pool.execute(
        'UPDATE social_media_links SET url = ?, username = ?, display_name = ?, updated_at = CURRENT_TIMESTAMP WHERE platform = ?',
        [url, username, displayName, platform]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating social media link:', error);
      throw error;
    }
  }

  // Get all team members
  static async getAllTeamMembers() {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM team_members WHERE is_active = TRUE ORDER BY sort_order, name'
      );
      return rows;
    } catch (error) {
      console.error('Error fetching team members:', error);
      throw error;
    }
  }

  // Get a single team member by id
  static async getTeamMemberById(id) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM team_members WHERE id = ? LIMIT 1',
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      console.error('Error fetching team member by id:', error);
      throw error;
    }
  }

  // Add new team member
  static async addTeamMember(teamMemberData) {
    try {
      const { name, role, email, phone, bio = null, profileImageUrl = null } = teamMemberData;
      const [result] = await pool.execute(
        'INSERT INTO team_members (name, role, email, phone, bio, profile_image_url) VALUES (?, ?, ?, ?, ?, ?)',
        [name, role, email, phone, bio, profileImageUrl]
      );
      return result.insertId;
    } catch (error) {
      console.error('Error adding team member:', error);
      throw error;
    }
  }

  // Update team member
  static async updateTeamMember(id, teamMemberData) {
    try {
      const { name, role, email, phone, bio = null, profileImageUrl = null } = teamMemberData;
      const [result] = await pool.execute(
        'UPDATE team_members SET name = ?, role = ?, email = ?, phone = ?, bio = ?, profile_image_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [name, role, email, phone, bio, profileImageUrl, id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating team member:', error);
      throw error;
    }
  }

  // Update only team member profile image
  static async setTeamMemberImage(id, imageUrl) {
    try {
      const [result] = await pool.execute(
        'UPDATE team_members SET profile_image_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [imageUrl, id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating team member image:', error);
      throw error;
    }
  }

  // Delete team member
  static async deleteTeamMember(id) {
    try {
      const [result] = await pool.execute(
        'UPDATE team_members SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error deleting team member:', error);
      throw error;
    }
  }

  // Get all company values
  static async getAllCompanyValues() {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM company_values ORDER BY sort_order, value_name'
      );
      return rows;
    } catch (error) {
      console.error('Error fetching company values:', error);
      throw error;
    }
  }

  // Update company values
  static async updateCompanyValues(values) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      // First, deactivate all values
      await connection.execute('UPDATE company_values SET is_active = FALSE');
      
      // Then update or insert new values
      for (const { name, description, isActive = true, sortOrder = 0 } of values) {
        await connection.execute(
          `INSERT INTO company_values (value_name, description, is_active, sort_order) 
           VALUES (?, ?, ?, ?) 
           ON DUPLICATE KEY UPDATE 
           description = VALUES(description), 
           is_active = VALUES(is_active), 
           sort_order = VALUES(sort_order),
           updated_at = CURRENT_TIMESTAMP`,
          [name, description, isActive, sortOrder]
        );
      }
      
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      console.error('Error updating company values:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  // Get complete company profile
  static async getCompleteCompanyProfile() {
    try {
      const [settings] = await pool.execute('SELECT id, setting_key, setting_value, setting_type, category, created_at, updated_at FROM company_settings ORDER BY category, setting_key');
      const [contactInfo] = await pool.execute('SELECT * FROM company_contact_info ORDER BY contact_type, is_primary DESC');
      const [socialMedia] = await pool.execute('SELECT * FROM social_media_links WHERE is_active = TRUE ORDER BY sort_order');
      const [teamMembers] = await pool.execute('SELECT * FROM team_members WHERE is_active = TRUE ORDER BY sort_order');
      const [values] = await pool.execute('SELECT * FROM company_values WHERE is_active = TRUE ORDER BY sort_order');

      return {
        settings: settings.reduce((acc, setting) => {
          if (!acc[setting.category]) {
            acc[setting.category] = {};
          }
          acc[setting.category][setting.setting_key] = {
            value: setting.setting_value,
            type: setting.setting_type,
            id: setting.id,
            updated_at: setting.updated_at
          };
          return acc;
        }, {}),
        contactInfo: contactInfo.reduce((acc, contact) => {
          acc[contact.contact_type] = {
            value: contact.contact_value,
            display_name: contact.display_name,
            is_primary: contact.is_primary
          };
          return acc;
        }, {}),
        socialMedia: socialMedia.reduce((acc, social) => {
          acc[social.platform] = {
            url: social.url,
            username: social.username,
            display_name: social.display_name
          };
          return acc;
        }, {}),
        teamMembers: teamMembers.map(member => ({
          id: member.id,
          name: member.name,
          role: member.role,
          email: member.email,
          phone: member.phone,
          bio: member.bio,
          profile_image_url: member.profile_image_url
        })),
        values: values.map(value => ({
          name: value.value_name,
          description: value.description,
          is_active: value.is_active
        }))
      };
    } catch (error) {
      console.error('Error fetching complete company profile:', error);
      throw error;
    }
  }

  // Get one setting by key
  static async getSetting(settingKey) {
    try {
      const [rows] = await pool.execute(
        'SELECT setting_key, setting_value, category, setting_type FROM company_settings WHERE setting_key = ? LIMIT 1',
        [settingKey]
      );
      return rows[0] || null;
    } catch (error) {
      console.error('Error fetching setting:', error);
      throw error;
    }
  }
}
