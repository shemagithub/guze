import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaSearch, FaTimes } from "react-icons/fa";
import BlueSmokeLoader from "~components/BlueSmokeLoader";

import { API_BASE_URL, IMAGE_BASE } from '~config/api';

const Search = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'products', 'gallery'
  const searchRef = useRef(null);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) && 
          searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search function
  const performSearch = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    setIsLoading(true);
    try {
      const [productsResponse, galleryResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/products/search?q=${encodeURIComponent(query)}`),
        fetch(`${API_BASE_URL}/gallery/search?q=${encodeURIComponent(query)}`)
      ]);

      const products = productsResponse.ok ? await productsResponse.json() : [];
      const galleryItems = galleryResponse.ok ? await galleryResponse.json() : [];

      // Format results
      const formattedResults = {
        products: products.map(item => ({
          id: item.id,
          type: 'product',
          title: item.title || 'Product',
          description: item.description || item.details || '',
          price: item.price,
          image: item.frontimage ? `${IMAGE_BASE}${item.frontimage}` : null,
          category: 'Store'
        })),
        gallery: galleryItems.map(item => ({
          id: item.id,
          type: 'gallery',
          title: item.title || 'Artwork',
          description: item.description || item.medium_description || '',
          price: item.price,
          image: item.frontimage ? `${IMAGE_BASE}${item.frontimage}` : null,
          artist: item.artist,
          category: 'Art Gallery'
        }))
      };

      setSearchResults(formattedResults);
      setShowDropdown(true);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle input change with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        performSearch(searchQuery);
      } else {
        setSearchResults([]);
        setShowDropdown(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Handle search result click
  const handleResultClick = (result) => {
    if (result.type === 'product') {
      navigate('/store');
    } else if (result.type === 'gallery') {
      navigate('/artgallery');
    }
    setShowDropdown(false);
    setSearchQuery('');
  };

  // Clear search
  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setShowDropdown(false);
  };

  // Get filtered results based on active tab
  const getFilteredResults = () => {
    if (activeTab === 'products') return searchResults.products || [];
    if (activeTab === 'gallery') return searchResults.gallery || [];
    return [...(searchResults.products || []), ...(searchResults.gallery || [])];
  };

  const filteredResults = getFilteredResults();

  return (
    <div className="relative flex items-center" ref={searchRef}>
      <div className="relative">
        <input
          type="text"
          placeholder="Search products and artworks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-[150px] sm:w-[200px] lg:w-[300px] h-10 pl-5 pr-12 text-gray-600 
            bg-[#ece2c6] rounded-full 
            shadow-[inset_0_6px_6px_rgba(0,0,0,0.1),_0_1px_2px_rgba(0,0,0,0.05)]
            focus:outline-none focus:ring-2 focus:ring-[#2c2c6c]/20 
            transition-all duration-200"
        />
        
        {/* Search/Clear button */}
        <button 
          onClick={searchQuery ? clearSearch : () => performSearch(searchQuery)}
          className="absolute top-1 right-1 w-8 h-8 flex items-center justify-center bg-[#2c2c6c] 
            text-white rounded-full hover:bg-[#000000] focus:outline-none 
            focus:ring-2 focus:ring-[#2c2c6c]/50 transition-all duration-200"
          aria-label={searchQuery ? "Clear search" : "Search"}
        >
          {isLoading ? (
            <BlueSmokeLoader size={24} text="" />
          ) : searchQuery ? (
            <FaTimes className="h-4 w-4" />
          ) : (
            <FaSearch className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Search Dropdown */}
      {showDropdown && (
        <div 
          ref={dropdownRef}
          className="absolute top-full left-0 mt-2 w-[280px] sm:w-[300px] lg:w-[400px] bg-white rounded-xl shadow-lg border border-gray-200 z-50 max-h-96 overflow-hidden"
        >
          {/* Tab Navigation */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex-1 px-4 py-2 text-sm font-medium ${
                activeTab === 'all' 
                  ? 'text-[#2c2c6c] border-b-2 border-[#2c2c6c]' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              All ({filteredResults.length})
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`flex-1 px-4 py-2 text-sm font-medium ${
                activeTab === 'products' 
                  ? 'text-[#2c2c6c] border-b-2 border-[#2c2c6c]' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Store ({(searchResults.products || []).length})
            </button>
            <button
              onClick={() => setActiveTab('gallery')}
              className={`flex-1 px-4 py-2 text-sm font-medium ${
                activeTab === 'gallery' 
                  ? 'text-[#2c2c6c] border-b-2 border-[#2c2c6c]' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Gallery ({(searchResults.gallery || []).length})
            </button>
          </div>

          {/* Results */}
          <div className="max-h-80 overflow-y-auto">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-8">
                <BlueSmokeLoader size={72} text="Searching..." />
              </div>
            ) : filteredResults.length > 0 ? (
              filteredResults.map((result) => (
                <button
                  key={`${result.type}-${result.id}`}
                  onClick={() => handleResultClick(result)}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {result.image ? (
                      <img
                        src={result.image}
                        alt={result.title}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                        <span className="text-gray-400 text-xs">
                          {result.type === 'product' ? '📦' : '🎨'}
                        </span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 truncate">{result.title}</h4>
                      <p className="text-sm text-gray-600 truncate">
                        {result.description}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs bg-[#2c2c6c]/10 text-[#2c2c6c] px-2 py-1 rounded">
                          {result.category}
                        </span>
                        {result.price && (
                          <span className="text-sm font-medium text-green-600">
                            ${result.price}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))
            ) : searchQuery ? (
              <div className="px-4 py-8 text-center text-gray-500">
                <p>No results found for "{searchQuery}"</p>
                <p className="text-sm mt-1">Try different keywords</p>
              </div>
            ) : null}
          </div>

          {/* Footer */}
          {filteredResults.length > 0 && (
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
              <p className="text-xs text-gray-500 text-center">
                Click on any result to view in {activeTab === 'products' ? 'Store' : activeTab === 'gallery' ? 'Gallery' : 'Store or Gallery'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Search;
