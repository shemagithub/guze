import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaUpload, FaCheck } from 'react-icons/fa';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import Seo from '~components/SEO/Seo';
import OrderProgress from '~components/OrderProgress';
import PhoneInput from '~components/PhoneInput';
import { useAuth } from '~contexts/AuthContext.jsx';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

function getCustomOrderFieldErrors(formData) {
  const errors = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneDigits = String(formData.phone || '').replace(/\D/g, '');

  if (!String(formData.names || '').trim()) {
    errors.names = 'Please enter your name.';
  }
  if (!String(formData.email || '').trim()) {
    errors.email = 'Please enter your email.';
  } else if (!emailRegex.test(String(formData.email).trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!String(formData.phone || '').trim()) {
    errors.phone = 'Please enter your phone number.';
  } else if (phoneDigits.length < 9) {
    errors.phone = 'Please enter a valid phone number (at least 9 digits).';
  }
  if (!String(formData.idea || '').trim()) {
    errors.idea = 'Please describe your custom order idea.';
  }
  if (formData.shoe_option === 'own' && !formData.shoe_image) {
    errors.shoe_image = 'Please upload a photo of your shoes.';
  }

  return errors;
}

const SHOE_OPTIONS = [
  {
    value: 'company',
    title: 'Use GUZE shoes',
    description: 'We provide the base pair for your custom design.',
  },
  {
    value: 'own',
    title: 'Use my own shoes',
    description: 'You bring or send your own pair — upload a clear photo below.',
  },
];

const CustomOrderPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth?.() || { user: null };
  const fileInputRef = useRef(null);
  const shoeFileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    names: '',
    email: '',
    phone: '',
    idea: '',
    shoe_option: 'company',
    shoe_image: null,
    images: []
  });
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingShoeImage, setUploadingShoeImage] = useState(false);
  const [isDraggingShoe, setIsDraggingShoe] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const isFormComplete = useMemo(
    () => Object.keys(getCustomOrderFieldErrors(formData)).length === 0,
    [formData]
  );

  const inputClass = (field) =>
    `w-full px-4 py-3 bg-[#FEF7DD] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#333B8A] focus:border-transparent text-gray-900 placeholder-gray-400 ${
      fieldErrors[field] ? 'border-red-500 ring-1 ring-red-200' : 'border-gray-300'
    }`;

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
    if (error) setError('');
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleShoeOptionChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      shoe_option: value,
      shoe_image: value === 'own' ? prev.shoe_image : null,
    }));
    if (error) setError('');
    if (fieldErrors.shoe_option || fieldErrors.shoe_image) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.shoe_option;
        delete next.shoe_image;
        return next;
      });
    }
    if (value === 'company' && shoeFileInputRef.current) {
      shoeFileInputRef.current.value = '';
    }
  };

  const processShoeImageFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file for your shoes (JPG, PNG, etc.).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Shoe photo must be 10MB or smaller.');
      return;
    }

    setUploadingShoeImage(true);
    setError('');
    try {
      const preview = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setFormData((prev) => ({
        ...prev,
        shoe_option: 'own',
        shoe_image: { file, preview, name: file.name },
      }));
      if (fieldErrors.shoe_image) {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.shoe_image;
          return next;
        });
      }
    } catch {
      setError('Failed to process shoe photo. Please try again.');
    } finally {
      setUploadingShoeImage(false);
    }
  };

  const handleShoeImageUpload = async (e) => {
    const file = e.target.files?.[0];
    await processShoeImageFile(file);
    if (e.target) e.target.value = '';
  };

  const handleShoeDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingShoe(true);
  };

  const handleShoeDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingShoe(false);
  };

  const handleShoeDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingShoe(false);
    const file = e.dataTransfer.files?.[0];
    await processShoeImageFile(file);
  };

  const removeShoeImage = () => {
    setFormData((prev) => ({ ...prev, shoe_image: null }));
    if (shoeFileInputRef.current) shoeFileInputRef.current.value = '';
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
      if (fieldErrors.images) {
        setFieldErrors(prev => {
          const next = { ...prev };
          delete next.images;
          return next;
        });
      }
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

    const errors = getCustomOrderFieldErrors(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Please complete all required fields before creating your order.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      
      // Prepare form data
      const submitData = new FormData();
      submitData.append('names', formData.names);
      submitData.append('email', formData.email);
      submitData.append('phone', formData.phone);
      submitData.append('idea', formData.idea.trim());
      submitData.append('shoe_option', formData.shoe_option);
      
      if (formData.shoe_option === 'own' && formData.shoe_image?.file) {
        submitData.append('shoe_image', formData.shoe_image.file);
      }
      
      // Append reference images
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
        shoe_option: 'company',
        shoe_image: null,
        images: []
      });
      setFieldErrors({});
      
      // Clear file inputs
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      if (shoeFileInputRef.current) {
        shoeFileInputRef.current.value = '';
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
    <>
    <Seo
      title="Custom Order"
      description="Start a custom order with GUZE Kustomz — bespoke shoes, fashion, and design made to your vision. Upload your ideas and get a quote in Kigali, Rwanda."
      path="/custom-order"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'Custom Order' },
      ]}
    />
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
              className={inputClass('names')}
              placeholder="Enter your full name"
            />
            {fieldErrors.names && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.names}</p>
            )}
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
              className={inputClass('email')}
              placeholder="Enter your email address"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          {/* Phone Field */}
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
              Phone<span className="text-red-500">*</span>
            </label>
            <PhoneInput
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              required
              variant="default"
              error={Boolean(fieldErrors.phone)}
              placeholder="Phone number"
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.phone}</p>
            )}
          </div>

          {/* Shoes option */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Shoes for this custom order<span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              {SHOE_OPTIONS.map((option) => {
                const selected = formData.shoe_option === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleShoeOptionChange(option.value)}
                    className={`text-left rounded-xl border-2 p-4 transition-all ${
                      selected
                        ? 'border-[#333B8A] bg-white ring-2 ring-[#333B8A]/20'
                        : 'border-gray-200 bg-[#FEF7DD]/60 hover:border-[#333B8A]/40'
                    }`}
                  >
                    <p className="font-semibold text-gray-900">{option.title}</p>
                    <p className="mt-1 text-sm text-gray-600">{option.description}</p>
                  </button>
                );
              })}
            </div>

            {formData.shoe_option === 'own' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Photo of your shoes<span className="text-red-500">*</span>
                </label>
                <div
                  onClick={() => !uploadingShoeImage && shoeFileInputRef.current?.click()}
                  onDragOver={handleShoeDragOver}
                  onDragLeave={handleShoeDragLeave}
                  onDrop={handleShoeDrop}
                  className={`w-full min-h-[220px] bg-[#FEF7DD] border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all duration-200 relative ${
                    isDraggingShoe
                      ? 'border-[#333B8A] bg-[#fef5d0] scale-[1.01]'
                      : fieldErrors.shoe_image
                        ? 'border-red-500 ring-1 ring-red-200'
                        : 'border-gray-300 hover:border-[#333B8A] hover:bg-[#fef5d0]'
                  }`}
                >
                  <input
                    ref={shoeFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleShoeImageUpload}
                    className="hidden"
                    disabled={uploadingShoeImage}
                  />

                  {uploadingShoeImage ? (
                    <BlueSmokeLoader size={72} text="Processing photo..." />
                  ) : formData.shoe_image ? (
                    <div className="w-full p-4">
                      <div className="relative mx-auto max-w-xs group">
                        <img
                          src={formData.shoe_image.preview}
                          alt="Your shoes"
                          className="w-full h-40 object-cover rounded-lg border border-gray-300"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeShoeImage();
                          }}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-red-600"
                          aria-label="Remove shoe photo"
                        >
                          ×
                        </button>
                      </div>
                      <p className="mt-3 text-center text-sm text-gray-600 truncate px-2">
                        {formData.shoe_image.name}
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          shoeFileInputRef.current?.click();
                        }}
                        className="mt-3 mx-auto block px-5 py-2 bg-[#333B8A] text-white rounded-full text-sm font-medium hover:bg-[#2c2c6c]"
                      >
                        Replace photo
                      </button>
                    </div>
                  ) : (
                    <>
                      <FaUpload className={`text-5xl mb-4 ${isDraggingShoe ? 'text-[#333B8A]' : 'text-gray-400'}`} />
                      <p className="text-base font-medium text-gray-800">
                        {isDraggingShoe ? 'Drop your shoe photo here' : 'Drag & drop or click to upload'}
                      </p>
                      <p className="mt-2 text-sm text-gray-500 text-center px-4">
                        Show the pair you want us to customize (top/side view works best)
                      </p>
                    </>
                  )}
                </div>
                {fieldErrors.shoe_image && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors.shoe_image}</p>
                )}
              </div>
            )}

            {formData.shoe_option === 'company' && (
              <p className="text-sm text-gray-600 bg-white border border-gray-200 rounded-lg px-4 py-3">
                GUZE will supply the base shoes for your custom design. No shoe photo needed.
              </p>
            )}
          </div>

          {/* Image Upload Section */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reference Images <span className="text-gray-500 font-normal">(optional)</span>
            </label>
            <div
              onClick={() => !uploadingImages && fileInputRef.current?.click()}
              className={`w-full min-h-[200px] sm:min-h-[250px] bg-[#FEF7DD] border-2 border-dashed
                rounded-lg flex flex-col items-center justify-center cursor-pointer
                hover:border-[#333B8A] hover:bg-[#fef5d0] transition-all duration-200
                relative ${
                  fieldErrors.images ? 'border-red-500 ring-1 ring-red-200' : 'border-gray-300'
                }`}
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
                    Optional — add photos to help us understand your design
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
            {fieldErrors.images && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.images}</p>
            )}
          </div>

          {/* Idea/Notes Text Area */}
          <div>
            <label htmlFor="idea" className="block text-sm font-medium text-gray-700 mb-2">
              Tell us your idea<span className="text-red-500">*</span>
            </label>
            <textarea
              id="idea"
              name="idea"
              value={formData.idea}
              onChange={handleInputChange}
              required
              rows={6}
              className={`${inputClass('idea')} resize-y`}
              placeholder="Tell us your idea, and/or important notes to consider while bringing your idea to life."
            />
            {fieldErrors.idea && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.idea}</p>
            )}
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
            disabled={submitting || !isFormComplete}
            className="w-full bg-[#FFA500] text-white text-lg font-bold py-4 px-6 rounded-full
              hover:bg-[#ffc133] hover:text-[#2c2c6c] transition-all duration-200
              shadow-lg hover:shadow-xl active:transform active:scale-95
              disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#FFA500] disabled:hover:text-white disabled:active:scale-100
              flex items-center justify-center gap-2"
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
            <div className="text-center mb-6 w-full">
              <p className="text-gray-800 text-lg sm:text-xl font-medium mb-2">
                Your order just landed at Guze.
              </p>
              <p className="text-gray-800 text-base sm:text-lg mb-4">
                Your custom pair is officially in motion.
              </p>
              <OrderProgress type="custom" status="pending" compact className="text-left" />
              <p className="mt-3 text-xs text-gray-500">
                Track updates anytime in your Profile → Custom Orders tab.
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
            <button
              type="button"
              onClick={() => {
                handleCloseModal();
                navigate('/profile');
              }}
              className="mt-3 w-full text-[#333B8A] font-medium text-sm hover:underline"
            >
              View my custom orders
            </button>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

export default CustomOrderPage;

