import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  GuzeAddButton,
  GuzeFilterPanel,
  GuzeSearchField,
  PanelCheckbox,
  PanelSelect,
  ServicesTable,
  ServiceForm,
  ServiceDetails,
  BackendStatus,
} from "../components";
import { HiOutlineWrenchScrewdriver, HiOutlineXCircle } from "react-icons/hi2";
import { 
  getServices, 
  createService, 
  updateService, 
  deleteService, 
  searchServices,
  getServiceStats,
  getServiceCategories,
  Service,
  SearchFilters 
} from "../api/services";

const Services = () => {
  const location = useLocation();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    total: number;
    recent: number;
    averageRating: number | null;
    minRating: number | null;
    maxRating: number | null;
    byCategory: Array<{ category: string; count: number }>;
    byStatus: Array<{ is_active: boolean; count: number }>;
  } | null>(null);
  const [categories, setCategories] = useState<string[]>(['All']);
  
  // Filter state
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showActiveOnly, setShowActiveOnly] = useState(true);
  const [draftCategory, setDraftCategory] = useState('All');
  const [draftActiveOnly, setDraftActiveOnly] = useState(true);
  
  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [backendOnline, setBackendOnline] = useState(true);

  // Fetch services with current filters
  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (searchQuery.trim()) {
        const filters: SearchFilters = { q: searchQuery.trim() };
        if (selectedCategory !== 'All') filters.category = selectedCategory;
        
        const result = await searchServices(filters);
        setServices(result.services);
      } else {
        const result = await getServices(selectedCategory === 'All' ? undefined : selectedCategory, showActiveOnly);
        setServices(result.services);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch services');
      console.error('Error fetching services:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery, showActiveOnly]);

  // Fetch stats and categories
  const fetchStatsAndCategories = useCallback(async () => {
    try {
      const [statsData, categoriesData] = await Promise.all([
        getServiceStats(),
        getServiceCategories()
      ]);
      
      // Ensure stats data has proper structure
      const safeStats = {
        total: statsData?.total || 0,
        recent: statsData?.recent || 0,
        averageRating: statsData?.averageRating || null,
        minRating: statsData?.minRating || null,
        maxRating: statsData?.maxRating || null,
        byCategory: statsData?.byCategory || [],
        byStatus: statsData?.byStatus || []
      };
      
      setStats(safeStats);
      setCategories(categoriesData || ['All']);
    } catch (err) {
      console.error('Error fetching stats and categories:', err);
      // Set default values on error
      setStats({
        total: 0,
        recent: 0,
        averageRating: null,
        minRating: null,
        maxRating: null,
        byCategory: [],
        byStatus: []
      });
      setCategories(['All']);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchServices();
    fetchStatsAndCategories();
  }, [fetchServices, fetchStatsAndCategories]);

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchServices();
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory, showActiveOnly, fetchServices]);

  // Auto-open form when navigating to create-service route
  useEffect(() => {
    if (location.pathname === '/services/create-service') {
      handleAddService();
    }
  }, [location.pathname]);

  // Handle service operations
  const handleCreateService = async (serviceData: Omit<Service, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      await createService(serviceData);
      await fetchServices();
      await fetchStatsAndCategories();
      setIsFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create service');
      throw err;
    }
  };

  const handleUpdateService = async (serviceData: Omit<Service, 'id' | 'created_at' | 'updated_at'>) => {
    if (!selectedService) return;
    
    try {
      await updateService(selectedService.id, serviceData);
      await fetchServices();
      await fetchStatsAndCategories();
      setIsFormOpen(false);
      setSelectedService(null);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update service');
      throw err;
    }
  };

  const handleDeleteService = async (id: number) => {
    try {
      await deleteService(id);
      await fetchServices();
      await fetchStatsAndCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete service');
    }
  };

  const handleEditService = (service: Service) => {
    setSelectedService(service);
    setIsEditing(true);
    setIsFormOpen(true);
  };

  const handleViewService = (service: Service) => {
    setSelectedService(service);
    setIsDetailsOpen(true);
  };

  const handleAddService = () => {
    setSelectedService(null);
    setIsEditing(false);
    setIsFormOpen(true);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setShowActiveOnly(true);
    setDraftCategory('All');
    setDraftActiveOnly(true);
  };

  const applyFilters = () => {
    setSelectedCategory(draftCategory);
    setShowActiveOnly(draftActiveOnly);
  };

  const filtersActive = selectedCategory !== 'All' || !showActiveOnly;

  return (
    <div className="guze-page w-full min-w-0">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 mb-4">
            <HiOutlineWrenchScrewdriver className="text-3xl text-blue-600 dark:text-blue-400" />
            <h3 className="text-3xl dark:text-secondary text-primary font-bold max-sm:text-2xl">
              Services
            </h3>
          </div>
            <div className="flex items-center gap-4">
              <BackendStatus onStatusChange={setBackendOnline} />
              <GuzeAddButton
                onClick={handleAddService}
                disabled={!backendOnline}
                label="Add service"
              />
          </div>
        </div>
          <p className="text-gray-600 dark:text-gray-400 text-lg max-sm:text-base">
            Manage your comprehensive range of professional services
          </p>
              </div>
              
        {/* Backend Offline Message */}
        {!backendOnline && (
          <div className="mb-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
            <div className="flex items-center">
              <HiOutlineXCircle className="h-5 w-5 mr-2" />
              <div>
                <strong>Backend Server Offline</strong>
                <p className="text-sm mt-1">
                  The service management system is currently unavailable. Please make sure the backend server is running on https://backend.guzekustomz.com
                </p>
                </div>
                </div>
              </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
            </div>
        )}

        {/* Stats Section */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">{stats.total || 0}</div>
              <div className="text-gray-600 dark:text-gray-400">Total Services</div>
            </div>
            <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg text-center">
              <div className="text-3xl font-bold text-green-600 mb-2">{stats.recent || 0}</div>
              <div className="text-gray-600 dark:text-gray-400">Recent Services</div>
            </div>
            <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg text-center">
              <div className="text-3xl font-bold text-purple-600 mb-2">
                {stats.averageRating !== null && typeof stats.averageRating === 'number' 
                  ? stats.averageRating.toFixed(1) 
                  : '0.0'}
              </div>
              <div className="text-gray-600 dark:text-gray-400">Average Rating</div>
            </div>
            <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg text-center">
              <div className="text-3xl font-bold text-orange-600 mb-2">{categories.length - 1}</div>
              <div className="text-gray-600 dark:text-gray-400">Categories</div>
            </div>
          </div>
        )}

        {/* Search and Filters */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="flex-1">
              <GuzeSearchField
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search services..."
                widthClass="w-full"
              />
            </div>
            <GuzeFilterPanel
              active={filtersActive}
              onApply={applyFilters}
              onResetAll={clearFilters}
              sections={[
                {
                  id: "category",
                  title: "Category",
                  onReset: () => setDraftCategory("All"),
                  children: (
                    <PanelSelect
                      value={draftCategory}
                      onChange={setDraftCategory}
                      options={categories.map((c) => ({ value: c, label: c }))}
                    />
                  ),
                },
                {
                  id: "status",
                  title: "Status",
                  onReset: () => setDraftActiveOnly(true),
                  children: (
                    <PanelCheckbox
                      label="Active services only"
                      checked={draftActiveOnly}
                      onChange={setDraftActiveOnly}
                    />
                  ),
                },
              ]}
            />
          </div>
        </div>

        {/* Services Table */}
        <ServicesTable
          services={services}
          onEdit={handleEditService}
          onDelete={handleDeleteService}
          onView={handleViewService}
          loading={loading}
        />

        {/* Service Form Modal */}
        <ServiceForm
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setSelectedService(null);
            setIsEditing(false);
          }}
          onSubmit={isEditing ? handleUpdateService : handleCreateService}
          service={selectedService}
          title={isEditing ? 'Edit Service' : 'Create New Service'}
        />

        {/* Service Details Modal */}
        <ServiceDetails
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedService(null);
          }}
          service={selectedService}
        />
      </div>
    );
};

export default Services; 