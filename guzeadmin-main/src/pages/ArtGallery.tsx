import { GuzeAddButton, GuzeFilterPanel, GuzeSearchField, PanelNumberRange, ResponsiveTable } from "../components";
import GalleryTable from "../components/GalleryTable";
import { HiOutlinePaintBrush, HiOutlinePencil } from "react-icons/hi2";
import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useGallery } from "../hooks/useGallery";
import { getGalleryImageUrl } from "../utils/imageUtils";
import { formatFrw } from "../utils/currency";

const ArtGallery = () => {
  const navigate = useNavigate();
  const {
    items,
    loading,
    error,
    searchQuery,
    selectedArtist,
    priceRange,
    handleSearch,
    handleArtistFilter,
    handlePriceFilter,
    handleClearFilters,
    deleteGalleryItem,
  } = useGallery();

  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);
  const [draftMinPrice, setDraftMinPrice] = useState(priceRange.min);
  const [draftMaxPrice, setDraftMaxPrice] = useState(priceRange.max);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Debounced search
  const debouncedSearch = useCallback(
    (query: string) => {
      const timeoutId = setTimeout(() => {
        handleSearch(query);
      }, 500);
      return () => clearTimeout(timeoutId);
    },
    [handleSearch]
  );

  const handleSearchChange = (query: string) => {
    setLocalSearchQuery(query);
    debouncedSearch(query);
  };

  const handleCreateArtwork = () => {
    navigate('/gallery/create');
  };

  const handleViewArtwork = (id: number) => {
    navigate(`/gallery/${id}`);
  };

  const handleEditArtwork = (id: number) => {
    navigate(`/gallery/edit/${id}`);
  };

  return (
    <div className="guze-page w-full min-w-0">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <HiOutlinePaintBrush className="text-3xl text-purple-600 dark:text-purple-400" />
              <h3 className="text-3xl dark:text-secondary text-primary font-bold max-sm:text-2xl">
                Art Gallery
              </h3>
            </div>
            <GuzeAddButton onClick={handleCreateArtwork} label="Create artwork" />
          </div>
          <p className="text-gray-600 dark:text-gray-400 text-lg max-sm:text-base">
            Discover unique artworks from talented artists around the world
          </p>
        </div>

        {/* Search and Filters */}
        <div className="guze-page-toolbar mt-5">
          <div className="flex gap-3 items-center max-sm:flex-col max-sm:items-start">
            <GuzeSearchField
              value={localSearchQuery}
              onChange={handleSearchChange}
              placeholder="Search artworks..."
              widthClass="w-full sm:max-w-[18rem]"
            />
            <GuzeFilterPanel
              active={priceRange.min > 0 || priceRange.max < 10000}
              onApply={() => handlePriceFilter(draftMinPrice, draftMaxPrice)}
              onResetAll={() => {
                setDraftMinPrice(0);
                setDraftMaxPrice(10000);
                setLocalSearchQuery("");
                handleClearFilters();
              }}
              sections={[
                {
                  id: "price",
                  title: "Price range",
                  onReset: () => {
                    setDraftMinPrice(0);
                    setDraftMaxPrice(10000);
                  },
                  children: (
                    <PanelNumberRange
                      min={draftMinPrice}
                      max={draftMaxPrice}
                      onMinChange={setDraftMinPrice}
                      onMaxChange={setDraftMaxPrice}
                    />
                  ),
                },
              ]}
            />
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2 rounded ${viewMode === 'grid' ? 'bg-purple-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-primary dark:text-secondary'}`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-2 rounded ${viewMode === 'table' ? 'bg-purple-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-primary dark:text-secondary'}`}
            >
              Table
            </button>
          </div>
        </div>

        {/* Results Info */}
        <div className="px-4 sm:px-6 lg:px-8 mb-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {loading ? 'Loading...' : `${items.length} artwork${items.length !== 1 ? 's' : ''} found`}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="px-4 sm:px-6 lg:px-8 mb-4">
            <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded">
              {error}
            </div>
          </div>
        )}

        {/* Content */}
        {viewMode === 'table' ? (
          <div className="px-4 sm:px-6 lg:px-8">
            <GalleryTable
              items={items}
              onDelete={deleteGalleryItem}
              loading={loading}
            />
          </div>
        ) : (
          /* Grid View */
          <div className="px-4 sm:px-6 lg:px-8">
            {loading ? (
              <div className="flex justify-center items-center py-20">
                <div className="text-lg dark:text-secondary text-primary">Loading artworks...</div>
              </div>
            ) : items.length === 0 ? (
              <div className="flex justify-center items-center py-20">
                <div className="text-lg dark:text-secondary text-primary">No artworks found</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
                {items.map((artwork) => (
                  <div
                    key={artwork.id}
                    className="bg-white dark:bg-primary-dark rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow border border-gray-200 dark:border-gray-600"
                  >
                    <div className="relative">
                      {artwork.frontimage ? (
                        <img
                          src={getGalleryImageUrl(artwork.frontimage) || ''}
                          alt={artwork.title}
                          className="w-full h-48 object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent) {
                              parent.innerHTML = '<div class="flex items-center justify-center h-48 bg-gray-200 dark:bg-gray-700 text-primary/70 dark:text-secondary/80">No Image</div>';
                            }
                          }}
                        />
                      ) : (
                        <div className="w-full h-48 bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                          <div className="text-primary/70 dark:text-secondary/80">No Image</div>
                        </div>
                      )}
                      
                      {artwork.medium_description && (
                        <div className="absolute top-3 left-3">
                          <span className="px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-sm rounded-full">
                            {artwork.medium_description}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    <div className="p-4">
                      <h4 className="text-lg font-bold text-primary dark:text-secondary mb-1">
                        {artwork.title}
                      </h4>
                      <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                        by {artwork.artist || 'Unknown Artist'}
                      </p>
                      {artwork.description && (
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-3 line-clamp-2">
                          {artwork.description}
                        </p>
                      )}
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xl font-bold text-green-600 dark:text-green-400">
                          {formatFrw(artwork.price)}
                        </span>
                      </div>
                      
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleViewArtwork(artwork.id)}
                          className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          View
                        </button>
                        <button 
                          onClick={() => handleEditArtwork(artwork.id)}
                          className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                        >
                          <HiOutlinePencil className="text-lg" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

    </div>
  );
};

export default ArtGallery; 