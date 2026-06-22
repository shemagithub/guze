import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { HiOutlineChevronRight, HiOutlineXCircle } from "react-icons/hi";
import {
  ExportDropdown,
  GuzeAddButton,
  GuzeFilterPanel,
  GuzeSearchField,
  PanelDateInput,
  PanelSelect,
  Pagination,
  RowsPerPage,
  ResponsiveTable,
  BookingsTable,
  BookingForm,
  BookingDetails,
  BackendStatus,
} from "../components";
import { exportTableData, type ExportFormat } from "../utils/exportFile";
import { 
  getBookings, 
  createBooking, 
  updateBooking, 
  deleteBooking, 
  searchBookings,
  getBookingStats,
  Booking,
  SearchFilters 
} from "../api/bookings";

const Bookings = () => {
  const location = useLocation();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [draftService, setDraftService] = useState('');
  const [draftDate, setDraftDate] = useState('');
  
  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [backendOnline, setBackendOnline] = useState(true);

  // Calculate total pages
  const totalPages = Math.ceil(totalCount / rowsPerPage);

  // Fetch bookings with current filters
  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const filters: SearchFilters = {};
      if (searchQuery.trim()) filters.q = searchQuery.trim();
      if (statusFilter) filters.status = statusFilter;
      if (serviceFilter) filters.service = serviceFilter;
      if (dateFilter) filters.date = dateFilter;

      // Always use search if there are any filters, otherwise get all bookings
      const hasFilters = Object.keys(filters).length > 0;
      const result = hasFilters ? await searchBookings(filters) : await getBookings();
      
      // Apply client-side filtering for better search (searches in all fields)
      let filteredBookings = result.bookings;
      
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        filteredBookings = filteredBookings.filter(booking => {
          return (
            booking.first_name?.toLowerCase().includes(query) ||
            booking.last_name?.toLowerCase().includes(query) ||
            booking.email?.toLowerCase().includes(query) ||
            booking.phone?.toLowerCase().includes(query) ||
            booking.service?.toLowerCase().includes(query) ||
            booking.session?.toLowerCase().includes(query) ||
            booking.notes?.toLowerCase().includes(query) ||
            booking.id?.toString().includes(query) ||
            booking.user_id?.toString().includes(query) ||
            `${booking.first_name} ${booking.last_name}`.toLowerCase().includes(query)
          );
        });
      }
      
      setBookings(filteredBookings);
      setTotalCount(filteredBookings.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch bookings');
      console.error('Error fetching bookings:', err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, serviceFilter, dateFilter]);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      const statsData = await getBookingStats();
      setStats(statsData);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  }, []);

  // Handle booking operations
  const handleCreateBooking = async (bookingData: Omit<Booking, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      await createBooking(bookingData);
      await fetchBookings();
      await fetchStats();
      setIsFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create booking');
      throw err;
    }
  };

  const handleUpdateBooking = async (bookingData: Omit<Booking, 'id' | 'created_at' | 'updated_at'>) => {
    if (!selectedBooking) return;
    
    try {
      await updateBooking(selectedBooking.id, bookingData);
      await fetchBookings();
      await fetchStats();
      setIsFormOpen(false);
      setSelectedBooking(null);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update booking');
      throw err;
    }
  };

  const handleDeleteBooking = async (id: number) => {
    try {
      await deleteBooking(id);
      await fetchBookings();
      await fetchStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete booking');
    }
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      await updateBooking(id, { status: newStatus });
      await fetchBookings();
      await fetchStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update booking status');
      throw err;
    }
  };

  const handleEditBooking = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsEditing(true);
    setIsFormOpen(true);
  };

  const handleViewBooking = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsDetailsOpen(true);
  };

  const handleAddBooking = () => {
    setSelectedBooking(null);
    setIsEditing(false);
    setIsFormOpen(true);
  };

  // Initial load
  useEffect(() => {
    fetchBookings();
    fetchStats();
  }, [fetchBookings, fetchStats]);

  // Auto-open form when navigating to create-booking route
  useEffect(() => {
    if (location.pathname === '/bookings/create-booking') {
      handleAddBooking();
    }
  }, [location.pathname]);

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBookings();
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery, statusFilter, serviceFilter, dateFilter, fetchBookings]);

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Note: In a real implementation, you'd pass page and limit to the API
  };

  const handleRowsPerPageChange = (rows: number) => {
    setRowsPerPage(rows);
    setCurrentPage(1);
  };

  const handleExport = (format: ExportFormat) => {
    exportTableData(format, {
      filename: `bookings-${new Date().toISOString().split("T")[0]}`,
      headers: [
        "ID",
        "Customer",
        "Service",
        "Session",
        "Date",
        "Time",
        "People",
        "Status",
        "Email",
        "Phone",
        "Notes",
      ],
      rows: bookings.map((booking) => [
        booking.id,
        `${booking.first_name} ${booking.last_name}`,
        booking.service,
        booking.session || "",
        booking.booking_date,
        booking.booking_time,
        booking.number_of_people,
        booking.status || "pending",
        booking.email,
        booking.phone || "",
        booking.notes || "",
      ]),
    });
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('');
    setServiceFilter('');
    setDateFilter('');
    setDraftStatus('');
    setDraftService('');
    setDraftDate('');
  };

  const applyFilters = () => {
    setStatusFilter(draftStatus);
    setServiceFilter(draftService);
    setDateFilter(draftDate);
  };

  const filtersActive = Boolean(statusFilter || serviceFilter || dateFilter);

  useEffect(() => {
    setDraftStatus(statusFilter);
    setDraftService(serviceFilter);
    setDraftDate(dateFilter);
  }, [statusFilter, serviceFilter, dateFilter]);

  return (
    <div className="guze-page w-full min-w-0">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          <div className="guze-page-header">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                All bookings
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>All bookings</span>
              </p>
            </div>
            <div className="guze-page-actions">
              <BackendStatus onStatusChange={setBackendOnline} />
              <ExportDropdown onExport={handleExport} disabled={bookings.length === 0} />
              <GuzeAddButton
                onClick={handleAddBooking}
                disabled={!backendOnline}
                label="Add booking"
              />
            </div>
          </div>

          {/* Stats Cards */}
          {stats && (
            <div className="px-4 sm:px-6 lg:px-8 mt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-blackSecondary rounded-lg p-4 shadow">
                  <div className="text-2xl font-bold text-gray-900 dark:text-secondary">
                    {stats.total}
                  </div>
                  <div className="text-sm text-primary/70 dark:text-secondary/80">Total Bookings</div>
                </div>
                <div className="bg-white dark:bg-blackSecondary rounded-lg p-4 shadow">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {stats.today}
                  </div>
                  <div className="text-sm text-primary/70 dark:text-secondary/80">Today</div>
                </div>
                <div className="bg-white dark:bg-blackSecondary rounded-lg p-4 shadow">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {stats.recent}
                  </div>
                  <div className="text-sm text-primary/70 dark:text-secondary/80">This Week</div>
                </div>
                <div className="bg-white dark:bg-blackSecondary rounded-lg p-4 shadow">
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {stats.byStatus.find((s: any) => s.status === 'confirmed')?.count || 0}
                  </div>
                  <div className="text-sm text-primary/70 dark:text-secondary/80">Confirmed</div>
                </div>
            </div>
          </div>
          )}

          <div className="px-4 sm:px-6 lg:px-8 mt-8">
            {/* Backend Offline Message */}
            {!backendOnline && (
              <div className="mb-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
                <div className="flex items-center">
                  <HiOutlineXCircle className="h-5 w-5 mr-2" />
                  <div>
                    <strong>Backend Server Offline</strong>
                    <p className="text-sm mt-1">
                      The booking system is currently unavailable. Please make sure the backend server is running on https://backend.guzekustomz.com
                    </p>
                    <p className="text-sm mt-1">
                      To fix this: Navigate to the backend directory and run <code className="bg-yellow-200 px-1 rounded">npm start</code> or <code className="bg-yellow-200 px-1 rounded">node index.js</code>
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

            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="flex-1">
                <GuzeSearchField
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search bookings..."
                  widthClass="w-full"
                />
              </div>
              <GuzeFilterPanel
                active={filtersActive}
                onApply={applyFilters}
                onResetAll={clearFilters}
                sections={[
                  {
                    id: "status",
                    title: "Status",
                    onReset: () => setDraftStatus(""),
                    children: (
                      <PanelSelect
                        value={draftStatus}
                        onChange={setDraftStatus}
                        placeholder="All status"
                        options={[
                          { value: "pending", label: "Pending" },
                          { value: "confirmed", label: "Confirmed" },
                          { value: "cancelled", label: "Cancelled" },
                          { value: "completed", label: "Completed" },
                        ]}
                      />
                    ),
                  },
                  {
                    id: "service",
                    title: "Service",
                    onReset: () => setDraftService(""),
                    children: (
                      <PanelSelect
                        value={draftService}
                        onChange={setDraftService}
                        placeholder="All services"
                        options={[
                          { value: "PaintGuze", label: "PaintGuze" },
                          { value: "GuzeDance", label: "GuzeDance" },
                        ]}
                      />
                    ),
                  },
                  {
                    id: "date",
                    title: "Date",
                    onReset: () => setDraftDate(""),
                    children: (
                      <PanelDateInput
                        label="Booking date"
                        value={draftDate}
                        onChange={setDraftDate}
                      />
                    ),
                  },
                ]}
              />
            </div>
            
            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-0 sm:justify-between sm:items-center mb-6">
              <div className="text-sm text-primary/70 dark:text-secondary/80">
                Showing {bookings.length} of {totalCount} bookings
              </div>
              <div className="flex items-center gap-4">
                <RowsPerPage value={rowsPerPage} onChange={handleRowsPerPageChange} />
              </div>
            </div>
            
            {/* Bookings Table */}
            <BookingsTable
              bookings={bookings}
              onEdit={handleEditBooking}
              onDelete={handleDeleteBooking}
              onView={handleViewBooking}
              onStatusChange={handleStatusChange}
              loading={loading}
            />
            
            {/* Pagination */}
            {totalPages > 1 && (
            <div className="mt-6">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
            </div>
            )}
          </div>
        </div>

      {/* Booking Form Modal */}
      <BookingForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedBooking(null);
          setIsEditing(false);
        }}
        onSubmit={isEditing ? handleUpdateBooking : handleCreateBooking}
        booking={selectedBooking}
        title={isEditing ? 'Edit Booking' : 'Create New Booking'}
      />

      {/* Booking Details Modal */}
      <BookingDetails
        isOpen={isDetailsOpen}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedBooking(null);
        }}
        booking={selectedBooking}
      />
    </div>
  );
};

export default Bookings;
