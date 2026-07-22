import { API_BASE_URL } from '../config/api';
import { getAuthHeaders } from '../utils/auth';

const HELP_CENTER_BASE = `${API_BASE_URL}/help-center`;

class HelpCenterService {
  static async getAllContent() {
    try {
      const response = await fetch(`${HELP_CENTER_BASE}`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching help center content:', error);
      return { success: false, message: 'Failed to fetch help center content' };
    }
  }

  static async getPublicContent() {
    try {
      const response = await fetch(`${HELP_CENTER_BASE}/public`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching public help center content:', error);
      return { success: false, message: 'Failed to fetch help center content' };
    }
  }

  static async getItem(id) {
    try {
      const response = await fetch(`${HELP_CENTER_BASE}/${id}`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching help center item:', error);
      return { success: false, message: 'Failed to fetch help center item' };
    }
  }

  static async createItem(itemData) {
    try {
      const response = await fetch(`${HELP_CENTER_BASE}`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(itemData),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating help center item:', error);
      return { success: false, message: 'Failed to create help center item' };
    }
  }

  static async updateItem(id, updateData) {
    try {
      const response = await fetch(`${HELP_CENTER_BASE}/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updateData),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating help center item:', error);
      return { success: false, message: 'Failed to update help center item' };
    }
  }

  static async deleteItem(id) {
    try {
      const response = await fetch(`${HELP_CENTER_BASE}/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting help center item:', error);
      return { success: false, message: 'Failed to delete help center item' };
    }
  }

  static async updateMultipleItems(items) {
    try {
      const response = await fetch(`${HELP_CENTER_BASE}/multiple/update`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ items }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating multiple help center items:', error);
      return { success: false, message: 'Failed to update help center items' };
    }
  }

  static async reorderItems(items) {
    try {
      const response = await fetch(`${HELP_CENTER_BASE}/reorder`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ items }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error reordering help center items:', error);
      return { success: false, message: 'Failed to reorder help center items' };
    }
  }
}

export default HelpCenterService;
