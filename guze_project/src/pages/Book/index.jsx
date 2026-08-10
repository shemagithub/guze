import { useLocation } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '~contexts/AuthContext.jsx';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';
import Seo from '~components/SEO/Seo';
import PhoneInput from '~components/PhoneInput';

const BookingPage = () => {
  const location = useLocation();
  const { serviceDetails, servicePrefix, serviceSuffix, serviceImage, serviceDescription } = location.state || {};
  const { user } = useAuth?.() || { user: null };
  const [formData, setFormData] = useState({
    location: '',
    service: '',
    session: '',
    date: '',
    time: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    quantity: 0,
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingUserData, setLoadingUserData] = useState(false);
  const BOOKINGS_API = `${API_BASE_URL}/bookings`;

  // Utility function to extract first and last names from full name
  const extractNames = (fullName) => {
    if (!fullName || typeof fullName !== 'string') return { firstName: '', lastName: '' };
    const nameParts = fullName.trim().split(' ');
    return {
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' ') || ''
    };
  };

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);
  const maxIso = useMemo(() => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], []);

  // Auto-populate service details when serviceDetails is provided
  useEffect(() => {
    if (serviceDetails && !formData.service) {
      setFormData((prev) => ({
        ...prev,
        location: serviceDetails.locations?.[0] || prev.location
      }));
    }
  }, [serviceDetails]);

  useEffect(() => {
    // Prefill user info if logged in from context
    if (user) {
      // Extract first and last name from full name
      const fullName = user.name || user.fullName || '';
      const { firstName, lastName } = extractNames(fullName);

      setFormData((prev) => ({
        ...prev,
        firstName: prev.firstName || firstName || user.firstName || user.first_name || '',
        lastName: prev.lastName || lastName || user.lastName || user.last_name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || user.phoneNumber || ''
      }));
      
      // Show a brief success message
      if (firstName || lastName || user.email) {
        setSuccessMessage('User information loaded successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    } else {
      // Fallback: fetch current user via token using correct endpoint
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (token) {
        setLoadingUserData(true);
        (async () => {
          try {
            const res = await fetch(`${API_BASE_URL}/auth/verify`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
              const data = await res.json();
              const me = data.user;
              
              // Extract first and last name from full name
              const fullName = me.name || me.fullName || '';
              const { firstName, lastName } = extractNames(fullName);

              setFormData((prev) => ({
                ...prev,
                firstName: prev.firstName || firstName || me.firstName || me.first_name || '',
                lastName: prev.lastName || lastName || me.lastName || me.last_name || '',
                email: prev.email || me.email || '',
                phone: prev.phone || me.phone || me.phoneNumber || ''
              }));
              
              // Show a brief success message
              if (firstName || lastName || me.email) {
                setSuccessMessage('User information loaded successfully!');
                setTimeout(() => setSuccessMessage(''), 3000);
              }
            }
          } catch (error) {
            console.error('Error fetching user data:', error);
          } finally {
            setLoadingUserData(false);
          }
        })();
      }
    }

    if (!formData.date) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/available-slots/${formData.date}`);
        if (!res.ok) throw new Error('Failed to load available time slots');
        const data = await res.json();
        setAvailableSlots(Array.isArray(data.available_slots) ? data.available_slots : []);
      } catch (e) {
        const slots = [];
        for (let hour = 9; hour < 18; hour++) {
          slots.push(`${hour.toString().padStart(2, '0')}:00`);
          slots.push(`${hour.toString().padStart(2, '0')}:30`);
        }
        setAvailableSlots(slots);
      }
    })();
  }, [formData.date, user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    const { service, session, date, time, firstName, lastName, email, phone, quantity, notes } = formData;
    if (!service || !date || !time || !firstName || !lastName || !email) {
      setError('Please fill all required fields.');
      return;
    }
    // Validate session for GuzeDance only
    if (serviceDetails?.service === 'GuzeDance' || serviceDetails?.mainService === 'GuzeDance') {
      if (!session) {
      setError('Please select a session type.');
      return;
    }
    }
    
    // For PaintGuze, the service dropdown contains the session types, so no separate session field needed
    if ((quantity || 0) <= 0) {
      setError('Number of people must be greater than 0.');
      return;
    }
    if (formData.date < todayIso) {
      setError('Booking date cannot be in the past.');
      return;
    }
    if (availableSlots.length && !availableSlots.includes(time)) {
      setError('Selected time is no longer available. Please choose another.');
      return;
    }

    // Build the service field: include main service type for PaintGuze and GuzeDance
    // This ensures bookings are properly categorized in the database
    let finalService = service;
    let finalNotes = notes || '';
    
    // For PaintGuze and GuzeDance, include the main service category in the service field
    // Format: "PaintGuze - Group session" or "GuzeDance - Modern dance"
    if (serviceDetails?.mainService) {
      const mainService = serviceDetails.mainService; // 'PaintGuze' or 'GuzeDance'
      finalService = `${mainService} - ${service}`;
      
      // Add main service info to notes for additional reference
      // PaintGuze: session type is stored in service field, session field is null
      // GuzeDance: dance type is stored in service field, session type is in session field
      if (finalNotes) {
        finalNotes = `[${mainService}] ${finalNotes}`;
      } else {
        finalNotes = `[${mainService}]`;
      }
      
      // For GuzeDance, also include session type in notes for clarity
      if (mainService === 'GuzeDance' && formData.session) {
        finalNotes = `[${mainService} - ${formData.session}] ${notes || ''}`.trim();
      }
    }

    const payload = {
      service: finalService,
      number_of_people: Number(quantity),
      booking_date: date,
      booking_time: time,
      first_name: firstName,
      last_name: lastName,
      phone: phone || null,
      email,
      session: formData.session || null,
      notes: finalNotes || null,
      status: 'pending' // Set default status
    };

    setSubmitting(true);
    fetch(API_BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || 'Failed to create booking');
        setSuccessMessage('Booking created successfully. We will contact you soon.');
        // Reset form but keep service details if coming from Services page
        setFormData((prev) => ({
          ...prev,
          session: '',
          date: '',
          time: '',
          firstName: '',
          lastName: '',
          email: '',
          phone: '',
          quantity: 0,
          notes: ''
          // Keep service selected if serviceDetails exists (user might want to book again)
          // service field is kept so user can change it if needed
        }));
      })
      .catch((err) => setError(err.message))
      .finally(() => setSubmitting(false));
  };

  return (
    <>
    <Seo
      title="Book a Session"
      description="Book a painting session, creative workshop, or service with GUZE Kustomz in Kigali, Rwanda."
      path="/book"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'Book a Session' },
      ]}
    />
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-4 sm:gap-6 md:gap-8 lg:gap-20">
      {/* Booking Form */}
          <div className="bg-[#FEF7DD] p-10 rounded-3xl  max-w-xl">
          <h2 className="text-3xl font-bold mb-6 text-[#000000]">Book Us</h2>
          <p className="text-[#000000] text-lg mb-10">
              Book an appointment with us.
            </p>
          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Service Type Dropdown */}
                <div className="md:col-span-2">
                <div className="relative">
                  <select 
                    className="w-full p-3 h-12 pr-10 border border-black rounded-lg bg-[#FEF7DD]
                      focus:outline-none focus:ring-2 focus:ring-[#ffb400]/20 focus:border-[#000000]
                      transition-all duration-300 appearance-none"
                    value={formData.service}
                    onChange={(e) => setFormData({...formData, service: e.target.value})}
                    required
                  >
                    <option value="">Select Service</option>
                    {serviceDetails?.services.map((serv) => (
                      <option key={serv} value={serv}>{serv}</option>
                    ))}
                  </select>
                  
                  {/* Vertical Line and Dropdown Icon */}
                  <div className="absolute right-0 top-0 h-full pr-3 flex items-center pointer-events-none">
                    <div className="h-[100%] w-px bg-black mr-3"></div>
                    <svg 
                      className="w-4 h-6 text-gray-500" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth="2" 
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Session Dropdown - Only show for GuzeDance */}
              {serviceDetails?.service === 'GuzeDance' && serviceDetails?.sessions && (
                <div className="md:col-span-2">
                  <div className="relative">
                    <select 
                      className="w-full p-3 h-12 pr-10 border border-black rounded-lg bg-[#FEF7DD]
                        focus:outline-none focus:ring-2 focus:ring-[#ffb400]/20 focus:border-[#000000]
                        transition-all duration-300 appearance-none"
                      value={formData.session}
                      onChange={(e) => setFormData({...formData, session: e.target.value})}
                      required
                    >
                      <option value="">Select Session Type*</option>
                      {serviceDetails.sessions.map((session) => (
                        <option key={session} value={session}>{session}</option>
                      ))}
                    </select>
                    
                    {/* Vertical Line and Dropdown Icon */}
                    <div className="absolute right-0 top-0 h-full pr-3 flex items-center pointer-events-none">
                      <div className="h-[100%] w-px bg-black mr-3"></div>
                      <svg 
                        className="w-4 h-6 text-gray-500" 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth="2" 
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              )}
              
               {/* Number of People Input */}
               <div className="md:col-span-2">
                <div className="relative">
                  <input 
                    type="number"
                    className="w-full h-12 p-3 pr-16 border border-black rounded-lg bg-[#FEF7DD]
                      focus:outline-none focus:ring-2 focus:ring-[#ffb400]/20 focus:border-[#000000]
                      transition-all duration-300 appearance-none"
                    placeholder="Enter Number People"
                    value={formData.people || ''}
                    onChange={(e) => {
                      const value = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
                      setFormData({...formData, people: value, quantity: value});
                    }}
                    min="0"
                    max="100"
                    required
                  />
                  
                  {/* Vertical Line and Up/Down Buttons */}
                  <div className="absolute right-0 top-0 h-full pr-3 flex items-center">
                    <div className="h-[100%] w-px bg-black mr-3"></div>
                    <div className="flex flex-col">
                      <button
                        type="button"
                        className="flex items-center justify-center w-4 h-4 hover:text-[#ffb400] transition-colors"
                        onClick={() => {
                          const currentValue = formData.people || formData.quantity || 0;
                          if (currentValue < 100) {
                            const next = currentValue + 1;
                            setFormData({...formData, people: next, quantity: next});
                          }
                        }}
                      >
                        <svg 
                          className="w-4 h-4" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            strokeWidth="2" 
                            d="M5 15l7-7 7 7"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="flex items-center justify-center w-4 h-4 hover:text-[#ffb400] transition-colors"
                        onClick={() => {
                          const currentValue = formData.people || formData.quantity || 0;
                          if (currentValue > 0) {
                            const next = currentValue - 1;
                            setFormData({...formData, people: next, quantity: next});
                          }
                        }}
                      >
                        <svg 
                          className="w-4 h-4" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            strokeWidth="2" 
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

            

              {/* Date and Time Inputs */}
              <div>
                <div className="relative">
                  {/* Calendar Icon and Line */}
                  <div className="absolute left-0 top-0 h-full pl-3 flex items-center pointer-events-none">
                    <svg 
                      className="w-5 h-5 text-gray-500" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth="2" 
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    <div className="h-[100%] w-px bg-black ml-3"></div>
                  </div>

                  <input 
                    type="date"
                    placeholder="Date*"
                    className="w-full p-3 h-12 pl-14 border border-black rounded-lg bg-[#FEF7DD]
                      focus:outline-none focus:ring-2 focus:ring-[#ffb400]/20 focus:border-[#000000]
                      transition-all duration-200 cursor-pointer
                      text-base sm:text-lg text-gray-700
                      active:ring-2
                      [&::-webkit-calendar-picker-indicator]:hidden
                      [&::-webkit-inner-spin-button]:hidden
                      [&::-webkit-clear-button]:hidden
                      appearance-none"
                    value={formData.date}
                    onChange={(e) => {
                      const selectedDate = e.target.value;
                      // Optional: Add date validation here
                      setFormData({...formData, date: selectedDate});
                    }}
                    min={new Date().toISOString().split('T')[0]} // Today's date
                    max={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]} // 30 days from now
                    required
                    onClick={(e) => e.target.showPicker()}
                  />
                </div>               
              </div>

              <div>
                <div className="relative">
                  {/* Clock Icon and Line */}
                  <div className="absolute left-0 top-0 h-full pl-3 flex items-center pointer-events-none">
                    <svg 
                      className="w-5 h-5 text-gray-500" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth="2" 
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <div className="h-[100%] w-px bg-black ml-3"></div>
                  </div>

                  {formData.date ? (
                    <select
                      className="w-full h-12 p-3 pl-20 border border-black rounded-lg bg-[#FEF7DD]
                        focus:outline-none focus:ring-2 focus:ring-[#ffb400]/20 focus:border-[#070605]
                        transition-all duration-200 cursor-pointer text-base sm:text-lg"
                      value={formData.time}
                      onChange={(e) => setFormData({...formData, time: e.target.value})}
                      required
                    >
                      <option value="">Select Time</option>
                      {availableSlots.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  ) : (
                    <input 
                      type="time"
                      placeholder="Time*"
                      className="w-full h-12 p-3 pl-20 border border-black rounded-lg bg-[#FEF7DD]
                        focus:outline-none focus:ring-2 focus:ring-[#ffb400]/20 focus:border-[#070605]
                        transition-all duration-200 cursor-pointer
                        text-base sm:text-lg
                        active:ring-2
                        [&::-webkit-calendar-picker-indicator]:hidden
                        [&::-webkit-inner-spin-button]:hidden
                        [&::-webkit-clear-button]:hidden
                        [&::-webkit-time-picker-indicator]:hidden
                        appearance-none"
                      value={formData.time}
                      onChange={(e) => {
                        const selectedTime = e.target.value;
                        setFormData({...formData, time: selectedTime});
                      }}
                      min="09:00"
                      max="18:00"
                      step="1800"
                      required
                      onClick={(e) => e.target.showPicker()}
                    />
                  )}
                </div>
              </div>

              {/* Contact Information */}
              <div>
                <input 
                  type="text"
                  placeholder={loadingUserData ? 'Loading...' : 'Last Name*'}
                  className="w-full h-12 p-3 border border-black rounded-lg bg-[#FEF7DD] disabled:opacity-50"
                  value={formData.lastName}
                  onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                  disabled={loadingUserData}
                  required
                />
              </div>

              <div>
                <input 
                  type="text"
                  placeholder={loadingUserData ? 'Loading...' : 'First Name*'}
                  className="w-full p-3 border h-12 border-black rounded-lg bg-[#FEF7DD] disabled:opacity-50"
                  value={formData.firstName}
                  onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                  disabled={loadingUserData}
                  required
                />
              </div>

              <div className="md:col-span-2">
                <PhoneInput
                  name="phone"
                  placeholder={loadingUserData ? 'Loading...' : 'Phone number*'}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  disabled={loadingUserData}
                  required
                  variant="cream"
                  className="h-12"
                  inputClassName="h-12 py-0"
                  selectClassName="h-12 py-0"
                />
              </div>

              <div className="md:col-span-2">
                <input 
                  type="email"
                  placeholder={loadingUserData ? 'Loading...' : 'Email Address*'}
                  className="w-full p-3 border h-12 border-black rounded-lg bg-[#FEF7DD] disabled:opacity-50"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  disabled={loadingUserData}
                  required
                />
              </div>

             

             
            </div>

            {/* Submit Button */}
            {error && (
              <div className="mt-4 text-red-600 font-medium">{error}</div>
            )}
            {successMessage && (
              <div className="mt-4 text-green-700 font-medium">{successMessage}</div>
            )}
            <div className="flex mt-8">
              <button 
                type="submit"
                disabled={submitting}
                className="bg-[#ffb400] text-white px-12 py-3 rounded-full text-lg font-bold 
                  hover:bg-[#ffc133] hover:text-[#333B8A]
                  transform hover:scale-105 transition-all duration-300 
                  shadow-[4px_4px_10px_rgba(0,0,0,0.15)] 
                  hover:shadow-[6px_6px_15px_rgba(0,0,0,0.2)]"
              >
                {submitting ? 'Booking...' : 'Book now'}
              </button>
            </div>
          </form>
          </div>

          <div className="bg-[#FEF7DD] p-4 sm:p-6 md:p-8 rounded-6xl">
            <div className="bg-white rounded-[30px] overflow-hidden min-h-[620px] sm:min-h-[620px]
              shadow-[0_4px_10px_-2px_rgba(0,0,0,0.2)]
              border-2 ">
              <div className="flex rounded-[30px]  shadow-[0_4px_10px_-2px_rgba(0,0,0,0.2)]
              border-2  min-h-[600px] flex-col items-center text-center h-full">
                {/* Title Section */}
                <h1 className="text-4xl sm:text-5xl font-bold mt-6 mb-4">
                  <span className="text-[#333B8A]">{servicePrefix}</span>
                  <span className="text-[#FF8C00]">{serviceSuffix}</span>

                </h1>

                {/* Image and Description Container */}
                <div className="relative w-full max-w-4xl mx-auto px-4 sm:px-6">
                  <div className="flex flex-col items-center gap-4 mb-6">
                    {/* Image Container */}
                    <div className="w-full max-w-md bg-white rounded-2xl p-4">
                      <img 
                        src={serviceImage} 
                        alt={servicePrefix} 
                        className="w-full h-[240px] sm:h-[280px] object-contain transform 
                          hover:scale-105 transition-transform duration-300
                          mx-auto rounded-xl"
                      />
                    </div>

                    {/* Description Container */}
                    <div className="w-full max-w-xl text-center px-4">
                      <p className="text-gray-700 text-base sm:text-lg leading-relaxed
                        max-w-prose mx-auto font-medium">
                       {serviceDescription}
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
         
            <div className="bg-black -mt-[30px] rounded-b-[30px] shadow-xl overflow-hidden 
              min-h-[20px] sm:min-h-[10px] relative z-[-1] border-x-2 border-b-2 border-black"></div>
          </div>
       
          </div>
           {/* Map */}
           <div className="h-40 sm:h-48 md:h-56 lg:h-64 w-full rounded-lg sm:rounded-xl 
             overflow-hidden shadow transition-all duration-200
             hover:shadow-lg focus-within:shadow-lg">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d255281.19891666543!2d30.103516!3d-1.944276!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x19dca4258ed8e797%3A0xf32b36a5411d0bc8!2sKigali%2C%20Rwanda!5e0!3m2!1sen!2s"
                  className="w-full h-full"
                  style={{ 
                    border: 0,
                    loading: 'lazy',
                    maxWidth: '100%'
                  }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Location Map"
                ></iframe>
              </div>
        </div>
      </div>
    </>
  );
};

export default BookingPage; 