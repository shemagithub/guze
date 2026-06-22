import {
  HiOutlineChevronRight,
  HiOutlineStar,
  HiOutlineTrash,
  HiOutlineEye,
} from "react-icons/hi";
import { useState, useEffect } from "react";
import { ExportDropdown, GuzeAddButton, GuzeSearchField, GuzeSortPanel, PanelRadioGroup } from "../components";
import { exportTableData, type ExportFormat } from "../utils/exportFile";
import { formatFrw } from "../utils/currency";

interface ProductRating {
  id: number;
  user_id: number;
  product_id: number;
  rating: number;
  created_at: string;
  updated_at: string;
  product: {
    title: string;
    price: number;
    frontimage: string;
    material?: string;
    size?: string;
  };
  user: {
    name: string;
    email: string;
  };
}

const Reviews = () => {
  const [ratings, setRatings] = useState<ProductRating[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [draftSortBy, setDraftSortBy] = useState('newest');
  const [selectedRating, setSelectedRating] = useState<ProductRating | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const API_BASE_URL = 'https://backend.guzekustomz.com/api';

  useEffect(() => {
    fetchAllRatings();
  }, []);

  const fetchAllRatings = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/products/ratings`);
      if (!response.ok) {
        throw new Error('Failed to fetch ratings');
      }
      const data = await response.json();
      
      // Transform the backend data to match our interface
      const transformedRatings: ProductRating[] = data.ratings.map((rating: any) => ({
        id: rating.id,
        user_id: rating.user_id,
        product_id: rating.product_id,
        rating: rating.rating,
        created_at: rating.created_at,
        updated_at: rating.updated_at,
        product: {
          title: rating.title,
          price: rating.price,
          frontimage: rating.frontimage,
          material: rating.material,
          size: rating.size,
        },
        user: {
          name: rating.name,
          email: rating.email,
        }
      }));

      setRatings(transformedRatings);
    } catch (err) {
      setError('Error fetching ratings');
      console.error('Error fetching ratings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this rating?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/products/ratings/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setRatings(prev => prev.filter(rating => rating.id !== id));
        // setSuccess('Rating deleted successfully!');
      } else {
        setError('Failed to delete rating');
      }
    } catch (err) {
      setError('Error deleting rating');
      console.error('Error deleting rating:', err);
    }
  };

  const handleView = (rating: ProductRating) => {
    setSelectedRating(rating);
    setShowModal(true);
  };

  const filteredRatings = ratings.filter(rating =>
    rating.product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rating.user.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedRatings = [...filteredRatings].sort((a, b) => {
    switch (sortBy) {
      case 'az':
        return a.product.title.localeCompare(b.product.title);
      case 'za':
        return b.product.title.localeCompare(a.product.title);
      case 'newest':
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case 'oldest':
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      default:
        return 0;
    }
  });

  const totalPages = Math.ceil(sortedRatings.length / rowsPerPage);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const currentRatings = sortedRatings.slice(startIndex, endIndex);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleExport = (format: ExportFormat) => {
    exportTableData(format, {
      filename: "reviews",
      headers: ["Product", "User", "Email", "Rating", "Date"],
      rows: sortedRatings.map((r) => [
        r.product.title,
        r.user.name,
        r.user.email,
        r.rating,
        formatDate(r.created_at),
      ]),
    });
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <HiOutlineStar
        key={index}
        className={`w-4 h-4 ${
          index < rating
            ? 'text-yellow-500 fill-current'
            : 'text-gray-300'
        }`}
      />
    ));
  };

  if (loading) {
    return (
      <div className="h-auto border-t border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
        <div className="dark:bg-primary-dark bg-secondary w-full flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading ratings...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-auto border-t border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
      <div className="dark:bg-primary-dark bg-secondary w-full ">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          <div className="guze-page-header">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                All Reviews ({ratings.length})
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>All reviews</span>
              </p>
            </div>
            <div className="guze-page-actions">
              <ExportDropdown onExport={handleExport} disabled={sortedRatings.length === 0} />
              <GuzeAddButton to="/reviews/create-review" label="Add a review" />
            </div>
          </div>

          {error && (
            <div className="px-4 sm:px-6 lg:px-8 mb-6">
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            </div>
          )}

          <div className="guze-page-toolbar mt-5">
            <GuzeSearchField
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search reviews..."
              widthClass="w-full sm:max-w-[18rem]"
            />
            <GuzeSortPanel
              active={sortBy !== "newest"}
              onApply={() => setSortBy(draftSortBy)}
              onResetAll={() => {
                setDraftSortBy("newest");
                setSortBy("newest");
              }}
              sections={[
                {
                  id: "sort",
                  title: "Sort by",
                  onReset: () => setDraftSortBy("default"),
                  children: (
                    <PanelRadioGroup
                      name="review-sort"
                      value={draftSortBy}
                      onChange={setDraftSortBy}
                      options={[
                        { value: "default", label: "Default" },
                        { value: "az", label: "A ? Z" },
                        { value: "za", label: "Z ? A" },
                        { value: "newest", label: "Newest" },
                        { value: "oldest", label: "Oldest" },
                      ]}
                    />
                  ),
                },
              ]}
            />
          </div>

          {/* Ratings Table */}
          <div className="px-4 sm:px-6 lg:px-8 mt-6">
            <div className="bg-white dark:bg-primary-dark rounded-xl shadow-lg border border-gray-200 dark:border-gray-600 overflow-hidden">
              <div className="guze-table-scroll table-responsive">
                <div className="guze-table-scroll"><table className="guze-table">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Product
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Rating
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-primary-dark divide-y divide-gray-200 dark:divide-gray-600">
                    {currentRatings.map((rating) => (
                      <tr key={rating.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-12 w-12">
                              <img
                                className="h-12 w-12 rounded-lg object-cover"
                                src={`https://backend.guzekustomz.com/productImage/${rating.product.frontimage}`}
                                alt={rating.product.title}
                                onError={(e) => {
                                  e.currentTarget.src = 'https://via.placeholder.com/48x48?text=No+Image';
                                }}
                              />
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-primary dark:text-secondary">
                                {rating.product.title}
                              </div>
                              <div className="text-sm text-primary/70 dark:text-secondary/80">
                                {formatFrw(rating.product.price)}
                              </div>
                              {rating.product.material && (
                                <div className="text-xs text-primary/70 dark:text-secondary/80">
                                  Material: {rating.product.material}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary">
                            {rating.user.name}
                          </div>
                          <div className="text-sm text-primary/70 dark:text-secondary/80">
                            {rating.user.email}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {renderStars(rating.rating)}
                            <span className="ml-2 text-sm text-primary dark:text-secondary">
                              ({rating.rating}/5)
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-primary dark:text-secondary">
                            {formatDate(rating.created_at)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleView(rating)}
                              className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                              title="View Details"
                            >
                              <HiOutlineEye className="text-lg" />
                            </button>
                            <button
                              onClick={() => handleDelete(rating.id)}
                              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                              title="Delete Rating"
                            >
                              <HiOutlineTrash className="text-lg" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          </div>

          {/* Pagination */}
          <div className="guze-page-footer">
            <div className="flex items-center gap-2">
              <span className="text-sm text-primary dark:text-secondary">Show</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="border border-primary/30 dark:border-secondary/30 rounded px-2 py-1 text-sm dark:bg-gray-700 dark:text-white"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <span className="text-sm text-primary dark:text-secondary">entries</span>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-primary/30 dark:border-secondary/30 rounded disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:text-white"
              >
                Previous
              </button>
              
              <span className="text-sm text-primary dark:text-secondary">
                Page {currentPage} of {totalPages}
              </span>
              
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-primary/30 dark:border-secondary/30 rounded disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:text-white"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Rating Details Modal */}
      {showModal && selectedRating && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-primary-dark rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-primary dark:text-secondary">
                  Rating Details
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                    Product
                  </label>
                  <div className="flex items-center">
                    <img
                      className="h-16 w-16 rounded-lg object-cover mr-4"
                      src={`https://backend.guzekustomz.com/productImage/${selectedRating.product.frontimage}`}
                      alt={selectedRating.product.title}
                      onError={(e) => {
                        e.currentTarget.src = 'https://via.placeholder.com/64x64?text=No+Image';
                      }}
                    />
                    <div>
                      <p className="text-lg font-medium text-primary dark:text-secondary">
                        {selectedRating.product.title}
                      </p>
                      <p className="text-gray-600 dark:text-gray-400">
                        {formatFrw(selectedRating.product.price)}
                      </p>
                      {selectedRating.product.material && (
                        <p className="text-sm text-primary/70 dark:text-secondary/80">
                          Material: {selectedRating.product.material}
                        </p>
                      )}
                      {selectedRating.product.size && (
                        <p className="text-sm text-primary/70 dark:text-secondary/80">
                          Size: {selectedRating.product.size}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                    User
                  </label>
                  <p className="text-primary dark:text-secondary">
                    {selectedRating.user.name}
                  </p>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedRating.user.email}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                    Rating
                  </label>
                  <div className="flex items-center">
                    {renderStars(selectedRating.rating)}
                    <span className="ml-2 text-lg font-medium text-primary dark:text-secondary">
                      {selectedRating.rating}/5
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Created
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {formatDate(selectedRating.created_at)}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                      Last Updated
                    </label>
                    <p className="text-primary dark:text-secondary">
                      {formatDate(selectedRating.updated_at)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    handleDelete(selectedRating.id);
                    setShowModal(false);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  Delete Rating
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reviews;
