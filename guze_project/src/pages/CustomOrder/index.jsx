import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaUpload, FaCheck } from 'react-icons/fa';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import { useAuth } from '~contexts/AuthContext.jsx';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const CustomOrderPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth?.() || { user: null };
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    names: '',
    email: '',
    phone: '',
    idea: '',
    images: []
  });
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);

  // Auto-populate user info if logged in
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (user || token) {
      const loadUserData = async () => {
        try {
          let userData = user;
          
          if (!userData && token) {
            const res = await fetch(`${API_BASE_URL}/auth/verify`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
              const data = await res.json();
              userData = data.user;
            }
          }
          
          if (userData) {
            const fullName = userData.name || userData.fullName || '';
            const nameParts = fullName.trim().split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';
            
            setFormData(prev => ({
              ...prev,
              names: prev.names || `${firstName} ${lastName}`.trim() || userData.firstName || userData.first_name || '',
              email: prev.email || userData.email || '',
              phone: prev.phone || userData.phone || userData.phoneNumber || ''
            }));
          }
        } catch (err) {
          console.error('Error loading user data:', err);
        }
      };
      
      loadUserData();
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear errors when user starts typing
    if (error) setError('');
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Validate file types and sizes
    const validFiles = files.filter(file => {
      const isValidType = file.type.startsWith('image/');
      const isValidSize = file.size <= 10 * 1024 * 1024; // 10MB max
      return isValidType && isValidSize;
    });

    if (validFiles.length !== files.length) {
      setError('Some files were invalid. Please upload images only (max 10MB each).');
      return;
    }

    setUploadingImages(true);
    setError('');

    try {
      const imagePromises = validFiles.map(file => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            resolve({
              file: file,
              preview: e.target.result,
              name: file.name
            });
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });

      const imagePreviews = await Promise.all(imagePromises);
      
      setFormData(prev => ({
        ...prev,
        images: [...prev.images, ...imagePreviews]
      }));
    } catch (err) {
      setError('Failed to process images. Please try again.');
      console.error('Image processing error:', err);
    } finally {
      setUploadingImages(false);
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleCloseModal = () => {
    setShowConfirmationModal(false);
    navigate('/store');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (!formData.names.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!formData.email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (!formData.phone.trim()) {
      setError('Please enter your phone number.');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      
      // Prepare form data
      const submitData = new FormData();
      submitData.append('names', formData.names);
      submitData.append('email', formData.email);
      submitData.append('phone', formData.phone);
      submitData.append('idea', formData.idea || '');
      
      // Append images
      formData.images.forEach((imageData, index) => {
        if (imageData.file) {
          submitData.append(`images`, imageData.file);
        }
      });

      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/custom-orders`, {
        method: 'POST',
        headers: headers,
        body: submitData
      });

      // Check if response is ok before parsing JSON
      if (!response.ok) {
        let errorMessage = 'Failed to create custom order';
        try {
          const errorData = await response.json();
          errorMessage = errorData?.error || errorData?.message || errorMessage;
        } catch (parseError) {
          // If response is not JSON, use status text
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      // Clear form data
      setFormData({
        names: '',
        email: '',
        phone: '',
        idea: '',
        images: []
      });
      
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      // Show confirmation modal
      setShowConfirmationModal(true);

    } catch (err) {
      setError(err.message || 'Failed to submit custom order. Please try again.');
      console.error('Submit error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-20 sm:pt-24 md:pt-28 pb-8 sm:pb-12 px-3 sm:px-6 md:px-8">
      <div className="max-w-4xl mx-auto">
      {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-6 w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full
            flex items-center justify-center border border-black sm:border-2
            shadow-md sm:shadow-lg hover:scale-105 hover:shadow-lg cursor-pointer
            transition-all duration-200"
        >
          <FaArrowLeft className="text-black text-base sm:text-xl" />
        </button>

        {/* Page Title */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#030303] mb-8 sm:mb-10">
          Custom order
        </h1>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Names Field */}
          <div>
            <label htmlFor="names" className="block text-sm font-medium text-gray-700 mb-2">
              Names<span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="names"
              name="names"
              value={formData.names}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 bg-[#FEF7DD] border border-gray-300 rounded-lg
                focus:outline-none focus:ring-2 focus:ring-[#333B8A] focus:border-transparent
                text-gray-900 placeholder-gray-400"
              placeholder="Enter your full name"
            />
          </div>

          {/* Email Field */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email<span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 bg-[#FEF7DD] border border-gray-300 rounded-lg
                focus:outline-none focus:ring-2 focus:ring-[#333B8A] focus:border-transparent
                text-gray-900 placeholder-gray-400"
              placeholder="Enter your email address"
            />
          </div>

          {/* Phone Field */}
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
              Phone<span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 bg-[#FEF7DD] border border-gray-300 rounded-lg
                focus:outline-none focus:ring-2 focus:ring-[#333B8A] focus:border-transparent
                text-gray-900 placeholder-gray-400"
              placeholder="Enter your phone number"
            />
          </div>

          {/* Image Upload Section */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reference Images
            </label>
            <div
              onClick={() => !uploadingImages && fileInputRef.current?.click()}
              className="w-full min-h-[200px] sm:min-h-[250px] bg-[#FEF7DD] border-2 border-dashed border-gray-300
                rounded-lg flex flex-col items-center justify-center cursor-pointer
                hover:border-[#333B8A] hover:bg-[#fef5d0] transition-all duration-200
                relative"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                disabled={uploadingImages}
              />
              
              {uploadingImages ? (
                <div className="flex flex-col items-center">
                  <BlueSmokeLoader size={96} text="Uploading images..." />
                </div>
              ) : formData.images.length === 0 ? (
                <>
                  <FaUpload className="text-5xl sm:text-6xl text-gray-400 mb-4" />
                  <button
                    type="button"
                    className="mt-2 px-6 py-2 bg-[#333B8A] text-white rounded-full
                      hover:bg-[#2c2c6c] transition-colors duration-200 font-medium"
                  >
                    Upload image
                  </button>
                  <p className="mt-4 text-sm text-gray-500 text-center px-4">
                    Click to upload reference images
                  </p>
                </>
              ) : (
                <div className="w-full p-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-4">
                    {formData.images.map((imageData, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={imageData.preview}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg border border-gray-300"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeImage(index);
                          }}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full
                            w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100
                            transition-opacity duration-200 hover:bg-red-600"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-6 py-2 bg-[#333B8A] text-white rounded-full
                      hover:bg-[#2c2c6c] transition-colors duration-200 font-medium"
                  >
                    Add more images
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Idea/Notes Text Area */}
          <div>
            <label htmlFor="idea" className="block text-sm font-medium text-gray-700 mb-2">
              Tell us your idea
            </label>
            <textarea
              id="idea"
              name="idea"
              value={formData.idea}
              onChange={handleInputChange}
              rows={6}
              className="w-full px-4 py-3 bg-[#FEF7DD] border border-gray-300 rounded-lg
                focus:outline-none focus:ring-2 focus:ring-[#333B8A] focus:border-transparent
                text-gray-900 placeholder-gray-400 resize-y"
              placeholder="Tell us your idea, and/or important notes to consider while bringing your idea to life."
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#FFA500] text-white text-lg font-bold py-4 px-6 rounded-full
              hover:bg-[#ffc133] hover:text-[#2c2c6c] transition-all duration-200
              shadow-lg hover:shadow-xl active:transform active:scale-95
              disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <BlueSmokeLoader size={24} text="" />
                <span>Creating Order...</span>
              </>
            ) : (
              'Create My Order'
            )}
          </button>
        </form>
      </div>

      {/* Confirmation Modal */}
      {showConfirmationModal && (
        <div className="fixed inset-0 z-guze-modal flex items-center justify-center p-4">
          {/* Dark Grey Background Overlay */}
          <div 
            className="absolute inset-0 bg-gray-800 bg-opacity-75"
            onClick={handleCloseModal}
          ></div>
          
          {/* White Modal */}
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 sm:p-10 flex flex-col items-center">
            {/* Orange Circle with Checkmark */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 bg-[#FFA500] rounded-full flex items-center justify-center mb-6">
              <FaCheck className="text-white text-3xl sm:text-4xl" />
            </div>
            
            {/* Confirmation Message */}
            <div className="text-center mb-8">
              <p className="text-gray-800 text-lg sm:text-xl font-medium mb-2">
                Your order just landed at Guze.
              </p>
              <p className="text-gray-800 text-lg sm:text-xl font-medium">
                Your custom pair is officially in motion.
              </p>
            </div>
            
            {/* Close Button */}
            <button
              onClick={handleCloseModal}
              className="w-full bg-[#FFA500] text-white font-semibold py-3 px-6 rounded-full
                hover:bg-[#ffc133] transition-all duration-200 shadow-md hover:shadow-lg
                active:transform active:scale-95"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomOrderPage;

