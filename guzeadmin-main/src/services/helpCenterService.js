const API_BASE_URL = 'https://backend.guzekustomz.com/api/help-center';

class HelpCenterService {
  // Get all help center content (admin)
  static async getAllContent() {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching help center content:', error);
      return { success: false, message: 'Failed to fetch help center content' };
    }
  }

  // Get public help center content (no auth)
  static async getPublicContent() {
    try {
      const response = await fetch(`${API_BASE_URL}/public`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching public help center content:', error);
      return { success: false, message: 'Failed to fetch help center content' };
    }
  }

  // Get single help center item
  static async getItem(id) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/${id}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching help center item:', error);
      return { success: false, message: 'Failed to fetch help center item' };
    }
  }

  // Create new help center item
  static async createItem(itemData) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(itemData)
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating help center item:', error);
      return { success: false, message: 'Failed to create help center item' };
    }
  }

  // Update help center item
  static async updateItem(id, updateData) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating help center item:', error);
      return { success: false, message: 'Failed to update help center item' };
    }
  }

  // Delete help center item
  static async deleteItem(id) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting help center item:', error);
      return { success: false, message: 'Failed to delete help center item' };
    }
  }

  // Update multiple items
  static async updateMultipleItems(items) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/multiple/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ items })
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating multiple help center items:', error);
      return { success: false, message: 'Failed to update help center items' };
    }
  }

  // Reorder items
  static async reorderItems(items) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/reorder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ items })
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
