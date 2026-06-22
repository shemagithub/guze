import React, { useState, useEffect } from 'react';
import { HiOutlineX } from 'react-icons/hi';
import { Booking } from '../api/bookings';
import GuzeButton from './GuzeButton';

interface BookingFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (booking: Omit<Booking, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  booking?: Booking | null;
  title: string;
}

const BookingForm: React.FC<BookingFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  booking,
  title
}) => {
  const [formData, setFormData] = useState({
    service: '',
    number_of_people: 1,
    booking_date: '',
    booking_time: '',
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    session: '',
    status: 'pending',
    notes: ''
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const statusOptions = [
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'completed', label: 'Completed' }
  ];

  const serviceOptions = [
    'Haircut & Styling',
    'Hair Coloring',
    'Hair Treatment',
    'Beard Trim',
    'Facial Treatment',
    'Manicure',
    'Pedicure',
    'Massage',
    'Makeup',
    'Eyebrow Shaping'
  ];

  // Generate time slots (9 AM to 6 PM, 30-minute intervals)
  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 9; hour < 18; hour++) {
      slots.push(`${hour.toString().padStart(2, '0')}:00`);
      slots.push(`${hour.toString().padStart(2, '0')}:30`);
    }
    return slots;
  };

  useEffect(() => {
    if (booking) {
      setFormData({
        service: booking.service || '',
        number_of_people: booking.number_of_people || 1,
        booking_date: booking.booking_date || '',
        booking_time: booking.booking_time || '',
        first_name: booking.first_name || '',
        last_name: booking.last_name || '',
        phone: booking.phone || '',
        email: booking.email || '',
        session: booking.session || '',
        status: booking.status || 'pending',
        notes: booking.notes || ''
      });
    } else {
      setFormData({
        service: '',
        number_of_people: 1,
        booking_date: '',
        booking_time: '',
        first_name: '',
        last_name: '',
        phone: '',
        email: '',
        session: '',
        status: 'pending',
        notes: ''
      });
    }
    setErrors({});
  }, [booking, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.service.trim()) {
      newErrors.service = 'Service is required';
    }

    if (!formData.booking_date) {
      newErrors.booking_date = 'Booking date is required';
    } else {
      const selectedDate = new Date(formData.booking_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        newErrors.booking_date = 'Booking date cannot be in the past';
      }
    }

    if (!formData.booking_time) {
      newErrors.booking_time = 'Booking time is required';
    }

    if (!formData.first_name.trim()) {
      newErrors.first_name = 'First name is required';
    }

    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Last name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    if (formData.number_of_people <= 0) {
      newErrors.number_of_people = 'Number of people must be greater than 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      await onSubmit(formData);
      onClose();
    } catch (error) {
      console.error('Error submitting booking:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'number_of_people' ? parseInt(value) || 1 : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white dark:bg-blackSecondary">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-secondary">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <HiOutlineX className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Service */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Service *
              </label>
              <select
                name="service"
                value={formData.service}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary ${
                  errors.service ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Select a service</option>
                {serviceOptions.map(service => (
                  <option key={service} value={service}>{service}</option>
                ))}
              </select>
              {errors.service && <p className="text-red-500 text-sm mt-1">{errors.service}</p>}
            </div>

            {/* Number of People */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Number of People *
              </label>
              <input
                type="number"
                name="number_of_people"
                value={formData.number_of_people}
                onChange={handleInputChange}
                min="1"
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary ${
                  errors.number_of_people ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.number_of_people && <p className="text-red-500 text-sm mt-1">{errors.number_of_people}</p>}
            </div>

            {/* Booking Date */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Booking Date *
              </label>
              <input
                type="date"
                name="booking_date"
                value={formData.booking_date}
                onChange={handleInputChange}
                min={new Date().toISOString().split('T')[0]}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary ${
                  errors.booking_date ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.booking_date && <p className="text-red-500 text-sm mt-1">{errors.booking_date}</p>}
            </div>

            {/* Booking Time */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Booking Time *
              </label>
              <select
                name="booking_time"
                value={formData.booking_time}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary ${
                  errors.booking_time ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Select time</option>
                {generateTimeSlots().map(time => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
              {errors.booking_time && <p className="text-red-500 text-sm mt-1">{errors.booking_time}</p>}
            </div>

            {/* First Name */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                First Name *
              </label>
              <input
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary ${
                  errors.first_name ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.first_name && <p className="text-red-500 text-sm mt-1">{errors.first_name}</p>}
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Last Name *
              </label>
              <input
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary ${
                  errors.last_name ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.last_name && <p className="text-red-500 text-sm mt-1">{errors.last_name}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Phone
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary ${
                  errors.email ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
            </div>

            {/* Session */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Session
              </label>
              <input
                type="text"
                name="session"
                value={formData.session}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary"
                placeholder="e.g., Group session, Private session"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
                Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary"
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-primary dark:text-secondary mb-1">
              Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-primary-dark dark:border-gray-600 dark:text-secondary"
              placeholder="Additional notes or special requests..."
            />
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <GuzeButton type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </GuzeButton>
            <GuzeButton type="submit" variant="primary" size="sm" loading={loading} disabled={loading}>
              {loading ? "Saving..." : booking ? "Update Booking" : "Create Booking"}
            </GuzeButton>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookingForm;
