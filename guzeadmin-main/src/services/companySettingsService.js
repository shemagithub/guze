import { API_BASE_URL } from '../config/api';
import { getAuthHeaders, getStoredToken } from '../utils/auth';

const COMPANY_SETTINGS_BASE = `${API_BASE_URL}/company-settings`;

class CompanySettingsService {
  // Get authentication headers
  static getAuthHeaders() {
    return getAuthHeaders();
  }

  // Public company basics (no auth required — login page, favicon, etc.)
  static async getPublicBasic() {
    const response = await fetch(`${COMPANY_SETTINGS_BASE}/public/basic`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Get complete company profile (requires auth)
  static async getCompanyProfile() {
    if (!getStoredToken()) {
      const err = new Error('Authentication required');
      err.status = 401;
      throw err;
    }
    const response = await fetch(`${COMPANY_SETTINGS_BASE}/profile`, {
      method: 'GET',
      headers: this.getAuthHeaders(),
    });

    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem('token');
      const err = new Error('Authentication required');
      err.status = 401;
      throw err;
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Update company settings
  static async updateCompanySettings(settings) {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/settings`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ settings })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating company settings:', error);
      throw error;
    }
  }

  // Update contact information
  static async updateContactInfo(contactInfo) {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/contact`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ contactInfo })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating contact info:', error);
      throw error;
    }
  }

  // Update social media links
  static async updateSocialMediaLinks(socialMedia) {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/social-media`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ socialMedia })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating social media links:', error);
      throw error;
    }
  }

  // Get team members
  static async getTeamMembers() {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/team`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching team members:', error);
      throw error;
    }
  }

  // Add team member
  static async addTeamMember(teamMemberData) {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/team`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(teamMemberData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error adding team member:', error);
      throw error;
    }
  }

  // Update team member
  static async updateTeamMember(id, teamMemberData) {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/team/${id}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(teamMemberData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating team member:', error);
      throw error;
    }
  }

  // Delete team member
  static async deleteTeamMember(id) {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/team/${id}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting team member:', error);
      throw error;
    }
  }

  // Update company values
  static async updateCompanyValues(values) {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/values`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ values })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating company values:', error);
      throw error;
    }
  }

  // Upload company logo
  static async uploadCompanyLogo(logoUrl) {
    try {
      const response = await fetch(`${COMPANY_SETTINGS_BASE}/logo`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ logoUrl })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error uploading company logo:', error);
      throw error;
    }
  }
}

export default CompanySettingsService;
