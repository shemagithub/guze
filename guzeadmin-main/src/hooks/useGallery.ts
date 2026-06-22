import { useState, useEffect, useCallback } from 'react';
import { galleryAPI, GalleryItem, CreateGalleryData, UpdateGalleryData, SearchParams } from '../utils/galleryApi';

export const useGallery = () => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArtist, setSelectedArtist] = useState('All');
  const [priceRange, setPriceRange] = useState({ min: 0, max: 10000 });

  const fetchGalleryItems = useCallback(async (params: SearchParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      const response: GalleryItem[] = await galleryAPI.getGalleryItems(params);
      setItems(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch gallery items');
    } finally {
      setLoading(false);
    }
  }, []);

  const searchItems = useCallback(async (query: string) => {
    if (!query.trim()) {
      await fetchGalleryItems();
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      const results = await galleryAPI.searchGalleryItems(query);
      setItems(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search items');
    } finally {
      setLoading(false);
    }
  }, []);

  const filterByArtist = useCallback(async (artist: string) => {
    if (artist === 'All') {
      await fetchGalleryItems();
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      const results = await galleryAPI.getGalleryItemsByArtist(artist);
      setItems(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to filter by artist');
    } finally {
      setLoading(false);
    }
  }, []);

  const filterByPriceRange = useCallback(async (min: number, max: number) => {
    try {
      setLoading(true);
      setError(null);
      const results = await galleryAPI.getGalleryItemsByPriceRange(min, max);
      setItems(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to filter by price range');
    } finally {
      setLoading(false);
    }
  }, []);

  const createGalleryItem = useCallback(async (itemData: CreateGalleryData) => {
    try {
      setLoading(true);
      setError(null);
      await galleryAPI.createGalleryItem(itemData);
      await fetchGalleryItems(); // Refresh the list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create gallery item');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchGalleryItems]);

  const updateGalleryItem = useCallback(async (id: number, itemData: UpdateGalleryData) => {
    try {
      setLoading(true);
      setError(null);
      await galleryAPI.updateGalleryItem(id, itemData);
      await fetchGalleryItems(); // Refresh the list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update gallery item');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchGalleryItems]);

  const deleteGalleryItem = useCallback(async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      await galleryAPI.deleteGalleryItem(id);
      await fetchGalleryItems(); // Refresh the list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete gallery item');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchGalleryItems]);

  const getGalleryItemById = useCallback(async (id: number): Promise<GalleryItem> => {
    try {
      setError(null);
      return await galleryAPI.getGalleryItemById(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch gallery item');
      throw err;
    }
  }, []);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      searchItems(query);
    } else {
      fetchGalleryItems();
    }
  }, [searchItems, fetchGalleryItems]);

  const handleArtistFilter = useCallback((artist: string) => {
    setSelectedArtist(artist);
    filterByArtist(artist);
  }, [filterByArtist]);

  const handlePriceFilter = useCallback((min: number, max: number) => {
    setPriceRange({ min, max });
    filterByPriceRange(min, max);
  }, [filterByPriceRange]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedArtist('All');
    setPriceRange({ min: 0, max: 10000 });
    fetchGalleryItems();
  }, [fetchGalleryItems]);

  // Initial fetch
  useEffect(() => {
    fetchGalleryItems();
  }, [fetchGalleryItems]);

  return {
    items,
    loading,
    error,
    searchQuery,
    selectedArtist,
    priceRange,
    fetchGalleryItems,
    searchItems,
    filterByArtist,
    filterByPriceRange,
    createGalleryItem,
    updateGalleryItem,
    deleteGalleryItem,
    getGalleryItemById,
    handleSearch,
    handleArtistFilter,
    handlePriceFilter,
    handleClearFilters,
  };
}; 