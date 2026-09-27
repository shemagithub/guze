import { API_BASE_URL } from '../config/api';

export type ProductStatus = 'available' | 'sold';
export type ProductReorder = 'on' | 'off';

export interface Product {
  id: number;
  title: string;
  details?: string;
  material?: string;
  size?: string;
  washable?: boolean;
  price: number;
  discount_price?: number;
  status?: ProductStatus;
  reorder?: ProductReorder;
  frontimage?: string;
  image1?: string;
  image2?: string;
  image3?: string;
  image4?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateProductData {
  title: string;
  details?: string;
  material?: string;
  size?: string;
  washable?: boolean;
  price: number;
  discount_price?: number;
  status?: ProductStatus;
  reorder?: ProductReorder;
  frontimage?: File;
  image1?: File;
  image2?: File;
  image3?: File;
  image4?: File;
}

export interface UpdateProductData extends Partial<CreateProductData> {}

export interface ProductResponse {
  id: number;
  title: string;
  details?: string;
  material?: string;
  size?: string;
  washable?: boolean;
  price: number;
  discount_price?: number;
  status?: ProductStatus;
  reorder?: ProductReorder;
  frontimage?: string;
  image1?: string;
  image2?: string;
  image3?: string;
  image4?: string;
}

export interface SearchParams {
  q?: string;
  min?: number;
  max?: number;
}

class ProductAPI {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      headers: {
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Helper method to create FormData for image uploads
  private createFormData(data: CreateProductData | UpdateProductData): FormData {
    const formData = new FormData();
    
    // Add text fields
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key.includes('image') && value instanceof File) {
          // Handle image files
          formData.append(key, value);
        } else if (typeof value === 'boolean') {
          // Handle boolean values as 1/0 for backend compatibility
          // Specifically required for 'washable' column
          formData.append(key, value ? '1' : '0');
        } else if (typeof value === 'number') {
          // Handle number values
          formData.append(key, value.toString());
        } else if (typeof value === 'string') {
          // Handle string values
          formData.append(key, value);
        }
      }
    });
    
    return formData;
  }

  // Get all products
  async getProducts(): Promise<Product[]> {
    return this.request<Product[]>('/products');
  }

  // Get product by ID
  async getProductById(id: number): Promise<Product> {
    return this.request<Product>(`/products/${id}`);
  }

  // Create new product with image uploads
  async createProduct(productData: CreateProductData): Promise<ProductResponse> {
    const formData = this.createFormData(productData);
    
    return this.request<ProductResponse>('/products', {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header for FormData - browser will set it automatically with boundary
    });
  }

  // Update product with image uploads
  async updateProduct(id: number, productData: UpdateProductData): Promise<{ message: string; affectedRows: number; product?: Product }> {
    const formData = this.createFormData(productData);
    
    return this.request<{ message: string; affectedRows: number; product?: Product }>(`/products/${id}`, {
      method: 'PUT',
      body: formData,
    });
  }

  async updateProductStatus(id: number, status: ProductStatus): Promise<{ message: string; affectedRows: number }> {
    const formData = new FormData();
    formData.append('status', status);
    return this.request<{ message: string; affectedRows: number }>(`/products/${id}`, {
      method: 'PUT',
      body: formData,
    });
  }

  async updateProductReorder(id: number, reorder: ProductReorder): Promise<{ message: string; affectedRows: number }> {
    const formData = new FormData();
    formData.append('reorder', reorder);
    return this.request<{ message: string; affectedRows: number }>(`/products/${id}`, {
      method: 'PUT',
      body: formData,
    });
  }

  // Delete product
  async deleteProduct(id: number): Promise<{ message: string; affectedRows: number }> {
    return this.request<{ message: string; affectedRows: number }>(`/products/${id}`, {
      method: 'DELETE',
    });
  }

  // Search products
  async searchProducts(query: string): Promise<Product[]> {
    return this.request<Product[]>(`/products/search?q=${encodeURIComponent(query)}`);
  }

  // Get products by price range
  async getProductsByPriceRange(min: number, max: number): Promise<Product[]> {
    return this.request<Product[]>(`/products/price-range?min=${min}&max=${max}`);
  }
}

export const productAPI = new ProductAPI(); 