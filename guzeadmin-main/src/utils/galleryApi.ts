// Gallery API utilities for art gallery management

import { API_BASE_URL } from '../config/api';
import {
  GalleryPrintFormData,
  PrintSizeOption,
} from './galleryPrintDefaults';

export type { PrintSizeOption, GalleryPrintFormData };

export interface GalleryItem {
  id: number;
  title: string;
  description?: string;
  medium_description?: string;
  artist?: string;
  price: number;
  frontimage?: string;
  image1?: string;
  image2?: string;
  image3?: string;
  image4?: string;
  print_available?: boolean;
  print_disclaimer?: string;
  print_framed_extra_rwf?: number;
  print_canvas_extra_rwf?: number;
  print_sizes?: PrintSizeOption[];
  print_config?: {
    available: boolean;
    disclaimer: string;
    framed_extra_rwf: number;
    canvas_extra_rwf: number;
    sizes: PrintSizeOption[];
  };
  created_at: string;
  updated_at: string;
}

export interface CreateGalleryData {
  title: string;
  description?: string;
  medium_description?: string;
  artist?: string;
  price: number;
  frontimage?: File;
  image1?: File;
  image2?: File;
  image3?: File;
  image4?: File;
  print_available?: boolean;
  print_disclaimer?: string;
  print_framed_extra_rwf?: number;
  print_canvas_extra_rwf?: number;
  print_sizes?: PrintSizeOption[];
}

export interface UpdateGalleryData extends Partial<CreateGalleryData> {}

export interface GalleryResponse {
  success: boolean;
  data?: GalleryItem | GalleryItem[];
  message?: string;
  error?: string;
}

export interface SearchParams {
  q?: string;
  artist?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse {
  items: GalleryItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class GalleryAPI {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}/gallery${endpoint}`;
    
    const defaultOptions: RequestInit = {
      headers: {
        ...options.headers,
      },
    };

    const response = await fetch(url, { ...defaultOptions, ...options });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  private createFormData(data: CreateGalleryData | UpdateGalleryData): FormData {
    const formData = new FormData();
    
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key.includes('image') && value instanceof File) {
          formData.append(key, value);
        } else if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else if (typeof value === 'boolean') {
          formData.append(key, value.toString());
        } else if (typeof value === 'number') {
          formData.append(key, value.toString());
        } else if (typeof value === 'string') {
          formData.append(key, value);
        }
      }
    });
    
    return formData;
  }

  async getGalleryItems(params: SearchParams = {}): Promise<GalleryItem[]> {
    const searchParams = new URLSearchParams();
    
    if (params.q) searchParams.append('q', params.q);
    if (params.artist) searchParams.append('artist', params.artist);
    if (params.minPrice) searchParams.append('minPrice', params.minPrice.toString());
    if (params.maxPrice) searchParams.append('maxPrice', params.maxPrice.toString());

    const queryString = searchParams.toString();
    const endpoint = queryString ? `?${queryString}` : '';
    
    return this.request<GalleryItem[]>(endpoint);
  }

  async getGalleryItemById(id: number): Promise<GalleryItem> {
    return this.request<GalleryItem>(`/${id}`);
  }

  async createGalleryItem(itemData: CreateGalleryData): Promise<GalleryResponse> {
    const formData = this.createFormData(itemData);
    
    return this.request<GalleryResponse>('', {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header for FormData - let the browser set it with boundary
    });
  }

  async updateGalleryItem(id: number, itemData: UpdateGalleryData): Promise<GalleryResponse> {
    const formData = this.createFormData(itemData);
    
    return this.request<GalleryResponse>(`/${id}`, {
      method: 'PUT',
      body: formData,
      // Don't set Content-Type header for FormData - let the browser set it with boundary
    });
  }

  async deleteGalleryItem(id: number): Promise<GalleryResponse> {
    return this.request<GalleryResponse>(`/${id}`, {
      method: 'DELETE',
    });
  }

  async searchGalleryItems(query: string): Promise<GalleryItem[]> {
    return this.request<GalleryItem[]>(`/search?q=${encodeURIComponent(query)}`);
  }

  async getGalleryItemsByArtist(artist: string): Promise<GalleryItem[]> {
    return this.request<GalleryItem[]>(`/artist/${encodeURIComponent(artist)}`);
  }

  async getGalleryItemsByPriceRange(min: number, max: number): Promise<GalleryItem[]> {
    return this.request<GalleryItem[]>(`/price-range?min=${min}&max=${max}`);
  }
}

export const galleryAPI = new GalleryAPI(); 