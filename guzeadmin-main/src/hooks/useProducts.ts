import { useState, useEffect, useCallback } from 'react';
import { productAPI, Product, CreateProductData, UpdateProductData, ProductStatus, ProductReorder } from '../utils/api';

export const useProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState({ min: 0, max: 10000 });

  // Fetch all products
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await productAPI.getProducts();
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch products');
    } finally {
      setLoading(false);
    }
  }, []);

  // Search products
  const searchProducts = useCallback(async (query: string) => {
    if (!query.trim()) {
      await fetchProducts();
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await productAPI.searchProducts(query);
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search products');
    } finally {
      setLoading(false);
    }
  }, [fetchProducts]);

  // Filter products by price range
  const filterByPriceRange = useCallback(async (min: number, max: number) => {
    try {
      setLoading(true);
      setError(null);
      const data = await productAPI.getProductsByPriceRange(min, max);
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to filter products by price');
    } finally {
      setLoading(false);
    }
  }, []);

  // Create product
  const createProduct = useCallback(async (productData: CreateProductData) => {
    try {
      setLoading(true);
      setError(null);
      const newProduct = await productAPI.createProduct(productData);
      setProducts(prev => [newProduct, ...prev]);
      return newProduct;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Update product
  const updateProduct = useCallback(async (id: number, productData: UpdateProductData) => {
    try {
      setLoading(true);
      setError(null);
      const result = await productAPI.updateProduct(id, productData);
      if (result.product) {
        setProducts(prev =>
          prev.map(product => (product.id === id ? { ...product, ...result.product } : product))
        );
        return result.product;
      }
      // Fallback: refetch list so image filenames match disk after compression rename
      await fetchProducts();
      return null;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update product');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchProducts]);

  const updateProductStatus = useCallback(async (id: number, status: ProductStatus) => {
    try {
      setError(null);
      await productAPI.updateProductStatus(id, status);
      setProducts(prev =>
        prev.map(product =>
          product.id === id ? { ...product, status } : product
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update product status');
      throw err;
    }
  }, []);

  const updateProductReorder = useCallback(async (id: number, reorder: ProductReorder) => {
    try {
      setError(null);
      await productAPI.updateProductReorder(id, reorder);
      setProducts(prev =>
        prev.map(product =>
          product.id === id ? { ...product, reorder } : product
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update re-order setting');
      throw err;
    }
  }, []);

  const patchProduct = useCallback((id: number, patch: Partial<Product>) => {
    setProducts(prev =>
      prev.map(product => (product.id === id ? { ...product, ...patch } : product))
    );
  }, []);

  // Delete product
  const deleteProduct = useCallback(async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      await productAPI.deleteProduct(id);
      setProducts(prev => prev.filter(product => product.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Get product by ID
  const getProductById = useCallback(async (id: number) => {
    try {
      setError(null);
      return await productAPI.getProductById(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch product');
      throw err;
    }
  }, []);

  // Handle search
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    searchProducts(query);
  }, [searchProducts]);

  // Handle price range filter
  const handlePriceRangeFilter = useCallback((min: number, max: number) => {
    setPriceRange({ min, max });
    filterByPriceRange(min, max);
  }, [filterByPriceRange]);

  // Clear filters and reset to all products
  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setPriceRange({ min: 0, max: 10000 });
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
    products,
    loading,
    error,
    searchQuery,
    priceRange,
    fetchProducts,
    searchProducts,
    filterByPriceRange,
    createProduct,
    updateProduct,
    updateProductStatus,
    updateProductReorder,
    patchProduct,
    deleteProduct,
    getProductById,
    handleSearch,
    handlePriceRangeFilter,
    clearFilters,
  };
}; 