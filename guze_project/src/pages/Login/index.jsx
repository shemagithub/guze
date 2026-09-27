import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';
﻿import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FaArrowLeft, FaEye, FaEyeSlash, FaCamera, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import Logo from '~assets/img/img-guze-menu-logo.png';
import { createUser, loginUser, sendVerificationCode, verifyCode, requestPasswordReset, resetPassword, verifyPasswordResetToken } from '~api/userService.js';
import PhoneInput from '~components/PhoneInput';
import { useAuth } from '~contexts/AuthContext';
import { syncGuestDataToServer } from '~utils/guestStorage';
import { getPostLoginNavigation } from '~utils/postLoginNavigation';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import Seo from '~components/SEO/Seo';

const EyeIcon = ({ onClick, isOpen }) => (
  <button 
    type="button"
    onClick={onClick}
    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
  >
    {isOpen ? <FaEye className="w-5 h-5" /> : <FaEyeSlash className="w-5 h-5" />}
  </button>
);

const LoginPage = () => {
  const [currentView, setCurrentView] = useState('login'); // 'login', 'register', 'reset', 'verifyCode', or 'newPassword'
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [resetEmail, setResetEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  
  // Form data states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    newPassword: '',
    confirmNewPassword: '',
    code: ''
  });
  
  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      const target = getPostLoginNavigation(location.state);
      navigate(target.pathname, { replace: true, state: target.state });
    }
  }, [isAuthenticated, navigate, location.state]);

  // Show success message from verification
  useEffect(() => {
    if (location.state?.message) {
      setSuccess(location.state.message);
      setTimeout(() => setSuccess(''), 5000);
    }
  }, [location.state]);

  // Check for reset token in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const token = urlParams.get('token');
    if (token) {
      setResetToken(token);
      setCurrentView('newPassword');
      // Verify token on load
      verifyResetToken(token);
    }
  }, [location.search]);

  const verifyResetToken = async (token) => {
    try {
      setIsLoading(true);
      setError('');
      await verifyPasswordResetToken(token);
      setSuccess('Token verified. Please enter your new password.');
    } catch (error) {
      setError(error.message || 'Invalid or expired reset token');
      setTimeout(() => {
        setCurrentView('reset');
        setResetToken('');
      }, 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfilePictureChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('Profile picture must be less than 5MB');
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file');
        return;
      }

      setProfilePicture(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicturePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setError('');
    }
  };

  const removeProfilePicture = () => {
    setProfilePicture(null);
    setProfilePicturePreview(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear specific field error
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
    setError('');
  };

  const validateForm = () => {
    const errors = {};
    
    if (currentView === 'register') {
      if (!formData.name.trim()) errors.name = 'Name is required';
      if (!formData.email.trim()) errors.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        errors.email = 'Please enter a valid email address';
      }
      if (!formData.phone.trim()) errors.phone = 'Phone number is required';
      else if (!/^\+?[1-9]\d{7,15}$/.test(formData.phone.replace(/[\s-]/g, ''))) {
        errors.phone = 'Please enter a valid phone number';
      }
      if (!formData.password) errors.password = 'Password is required';
      else if (formData.password.length < 6) {
        errors.password = 'Password must be at least 6 characters long';
      }
      if (!formData.confirmPassword) errors.confirmPassword = 'Please confirm your password';
      else if (formData.password !== formData.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match';
      }
      if (!acceptedTerms) {
        errors.acceptedTerms = 'You must accept the Terms and Conditions to create an account';
      }
    } else if (currentView === 'login') {
      if (!formData.email.trim()) errors.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        errors.email = 'Please enter a valid email address';
      }
      if (!formData.password) errors.password = 'Password is required';
    } else if (currentView === 'reset') {
      if (!formData.email.trim()) errors.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        errors.email = 'Please enter a valid email address';
      }
    } else if (currentView === 'verifyCode') {
      if (!formData.code) errors.code = 'Verification code is required';
      else if (formData.code.length !== 6) {
        errors.code = 'Verification code must be 6 digits';
      }
    } else if (currentView === 'newPassword') {
      if (!formData.newPassword) errors.newPassword = 'New password is required';
      else if (formData.newPassword.length < 6) {
        errors.newPassword = 'Password must be at least 6 characters long';
      }
      if (!formData.confirmNewPassword) errors.confirmNewPassword = 'Please confirm your new password';
      else if (formData.newPassword !== formData.confirmNewPassword) {
        errors.confirmNewPassword = 'Passwords do not match';
      }
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await loginUser(formData.email, formData.password);

      login(response.user, response.token);

      await syncGuestDataToServer(API_BASE_URL, response.token);

      setSuccess('Login successful! Redirecting...');

      const target = getPostLoginNavigation(location.state);
      setTimeout(() => {
        navigate(target.pathname, { replace: true, state: target.state });
      }, 1000);
    } catch (error) {
      if (error?.needsVerification) {
        setError('Please verify your email before signing in. Redirecting…');
        setTimeout(() => {
          navigate('/verification', {
            replace: true,
            state: {
              email: error.email || formData.email.trim().toLowerCase(),
              fromLogin: true,
              message: 'Enter the verification code we sent to your email to activate your account.',
            },
          });
        }, 600);
        return;
      }
      setError(error.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      const userData = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password,
        profilePicture: profilePicture
      };

      const response = await createUser(userData);

      setSuccess(
        response.emailSent
          ? 'Account created! Check your email for the verification code…'
          : 'Account created! Continue on the verification page…'
      );

      setTimeout(() => {
        navigate('/verification', {
          replace: true,
          state: {
            email: userData.email,
            fromRegister: true,
            emailSent: Boolean(response.emailSent),
            message: response.emailSent
              ? 'We sent a 6-digit code to your email. Enter it below to activate your account.'
              : 'Enter the code from your email, or tap Resend if you did not receive one.',
          },
        });
      }, 900);
    } catch (error) {
      if (error?.needsVerification) {
        setError(error.message || 'Please verify your existing account.');
        setTimeout(() => {
          navigate('/verification', {
            replace: true,
            state: {
              email: error.email || formData.email.trim().toLowerCase(),
              fromLogin: true,
              message: 'This email is registered but not verified yet. Enter or resend your code.',
            },
          });
        }, 600);
        return;
      }
      setError(error.message || 'Failed to create account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await requestPasswordReset(formData.email);
      setResetEmail(formData.email);
      setSuccess('Verification code sent to your email! Please check your inbox and enter the code below.');
      setCurrentView('verifyCode');
    } catch (error) {
      setError(error.message || 'Failed to send verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await verifyPasswordResetToken(resetEmail, formData.code);
      setVerificationCode(formData.code);
      setSuccess('Verification code verified! You can now set your new password.');
      setCurrentView('newPassword');
    } catch (error) {
      setError(error.message || 'Invalid verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewPassword = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await resetPassword(resetEmail, verificationCode, formData.newPassword);
      setSuccess('Password reset successfully! You can now login with your new password.');
      
      // Clear form data
      setFormData(prev => ({
        ...prev,
        newPassword: '',
        confirmNewPassword: '',
        code: ''
      }));
      
      // Redirect to login after a delay
      setTimeout(() => {
        setCurrentView('login');
        setResetEmail('');
        setVerificationCode('');
      }, 2000);
    } catch (error) {
      setError(error.message || 'Failed to reset password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearMessages = () => {
    setError('');
    setSuccess('');
    setAcceptedTerms(false);
    setValidationErrors({});
  };



  return (
    <>
    <Seo title="Login" description="Sign in to your GUZE Kustomz account." path="/login" noindex />
    <div className="bg-[#fef8e7] min-h-screen flex flex-col items-center pt-8 px-6">
      {/* Back Button - Positioned left */}
      <div className="w-full max-w-2xl">
        <Link to="/" 
          className="inline-flex items-center justify-center w-12 h-12 rounded-full 
            bg-white shadow-md hover:shadow-lg transition-all mb-12
            border-2 border-black/20 hover:border-black/30"
        >
          <FaArrowLeft className="text-2xl text-gray-800" />
        </Link>
      </div>

      {/* Logo — constrained on small screens */}
      <div className="mb-6 sm:mb-8 w-28 sm:w-36 md:w-44">
        <img src={Logo} alt="Guze Logo" className="w-full h-auto" />
      </div>

      {/* Welcome Text — smaller on mobile so it matches the form scale */}
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-8 sm:mb-10 md:mb-12 text-center md:text-left">
        Welcome to Guze
      </h1>

      {/* Success Message */}
      {success && (
        <div className="w-full max-w-2xl mb-6">
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center">
            <FaCheckCircle className="w-5 h-5 mr-2" />
            {success}
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="w-full max-w-2xl mb-6">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
            <FaExclamationTriangle className="w-5 h-5 mr-2" />
            {error}
          </div>
        </div>
      )}

      {/* Login/Register Container - Increased width */}
      <div className="w-full max-w-2xl">
        {currentView !== 'reset' && (
          /* Tab Navigation - Larger text */
          <div className="flex justify-center md:justify-start gap-8 sm:gap-12 mb-10 sm:mb-12">
            <button 
              onClick={() => {
                setCurrentView('login');
                clearMessages();
              }}
              className={`text-lg sm:text-xl pb-2 transition-all ${
                currentView === 'login' 
                  ? 'font-semibold border-b-2 border-black text-black' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Login
            </button>
            <button 
              onClick={() => {
                setCurrentView('register');
                clearMessages();
              }}
              className={`text-lg sm:text-xl pb-2 transition-all ${
                currentView === 'register' 
                  ? 'font-semibold border-b-2 border-black text-black' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Create account
            </button>
          </div>
        )}

        {/* Forms - Increased spacing and input sizes */}
        {currentView === 'login' && (
          <form className="space-y-6" onSubmit={handleLogin}>
            <div>
              <input
                type="email"
                name="email"
                placeholder="Email*"
                value={formData.email}
                onChange={handleInputChange}
                className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                  bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                  validationErrors.email 
                    ? 'border-red-300 focus:ring-red-500' 
                    : 'border-gray-300 focus:ring-[#FFA500]'
                  }`}
                required
              />
              {validationErrors.email && (
                <p className="text-red-500 text-sm mt-1">{validationErrors.email}</p>
              )}
            </div>
            
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password*"
                value={formData.password}
                onChange={handleInputChange}
                className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                  bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                  validationErrors.password 
                    ? 'border-red-300 focus:ring-red-500' 
                    : 'border-gray-300 focus:ring-[#FFA500]'
                  }`}
                required
              />
              <EyeIcon 
                onClick={() => setShowPassword(!showPassword)}
                isOpen={showPassword}
              />
              {validationErrors.password && (
                <p className="text-red-500 text-sm mt-1">{validationErrors.password}</p>
              )}
            </div>
            
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#FFA500] text-white py-4 rounded-xl font-semibold text-lg
                hover:bg-[#FF8C00] transition-all disabled:opacity-50 disabled:cursor-not-allowed
                transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <BlueSmokeLoader size={24} text="" className="mr-2" />
                  Logging in...
                </div>
              ) : (
                'Login'
              )}
            </button>
            
            <div className="text-center">
              <button 
                type="button"
                onClick={() => {
                  setCurrentView('reset');
                  clearMessages();
                }}
                className="text-[#0000FF] hover:underline text-base transition-colors"
              >
                I forgot my password
              </button>
            </div>
          </form>
        )}

        {currentView === 'register' && (
          <form className="space-y-6" onSubmit={handleRegister}>
            {/* Profile Picture Upload */}
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <div className="w-24 h-24 rounded-full border-4 border-gray-300 overflow-hidden bg-gray-100 flex items-center justify-center">
                  {profilePicturePreview ? (
                    <img 
                      src={profilePicturePreview} 
                      alt="Profile preview" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FaCamera className="w-8 h-8 text-gray-400" />
                  )}
                </div>
                <label 
                  htmlFor="profile-picture" 
                  className="absolute bottom-0 right-0 w-8 h-8 bg-[#FFA500] rounded-full flex items-center justify-center cursor-pointer hover:bg-[#FF8C00] transition-colors"
                >
                  <FaCamera className="w-4 h-4 text-white" />
                </label>
                <input
                  id="profile-picture"
                  type="file"
                  accept="image/*"
                  onChange={handleProfilePictureChange}
                  className="hidden"
                />
              </div>
              {profilePicture && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">{profilePicture.name}</span>
                  <button
                    type="button"
                    onClick={removeProfilePicture}
                    className="text-red-500 hover:text-red-700 text-sm underline"
                  >
                    Remove
                  </button>
                </div>
              )}
              <p className="text-sm text-gray-500 text-center">
                Upload a profile picture (optional)
              </p>
            </div>

            {/* Name Field */}
            <div>
              <input
                type="text"
                name="name"
                placeholder="Full Name*"
                value={formData.name}
                onChange={handleInputChange}
                className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                  bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                  validationErrors.name 
                    ? 'border-red-300 focus:ring-red-500' 
                    : 'border-gray-300 focus:ring-[#FFA500]'
                  }`}
                required
              />
              {validationErrors.name && (
                <p className="text-red-500 text-sm mt-1">{validationErrors.name}</p>
              )}
            </div>

            {/* Email Field */}
            <div>
              <input
                type="email"
                name="email"
                placeholder="Email Address*"
                value={formData.email}
                onChange={handleInputChange}
                className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                  bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                  validationErrors.email 
                    ? 'border-red-300 focus:ring-red-500' 
                    : 'border-gray-300 focus:ring-[#FFA500]'
                  }`}
                required
              />
              {validationErrors.email && (
                <p className="text-red-500 text-sm mt-1">{validationErrors.email}</p>
              )}
            </div>

            {/* Phone Field */}
            <div>
              <PhoneInput
                name="phone"
                placeholder="Phone number*"
                value={formData.phone}
                onChange={handleInputChange}
                variant="login"
                error={Boolean(validationErrors.phone)}
                required
                inputClassName="text-lg py-4"
                selectClassName="py-4 text-base"
              />
              {validationErrors.phone && (
                <p className="text-red-500 text-sm mt-1">{validationErrors.phone}</p>
              )}
            </div>

            {/* Password Field */}
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password*"
                value={formData.password}
                onChange={handleInputChange}
                className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                  bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                  validationErrors.password 
                    ? 'border-red-300 focus:ring-red-500' 
                    : 'border-gray-300 focus:ring-[#FFA500]'
                  }`}
                required
              />
              <EyeIcon 
                onClick={() => setShowPassword(!showPassword)}
                isOpen={showPassword}
              />
              {validationErrors.password && (
                <p className="text-red-500 text-sm mt-1">{validationErrors.password}</p>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Confirm Password*"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                  bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                  validationErrors.confirmPassword 
                    ? 'border-red-300 focus:ring-red-500' 
                    : 'border-gray-300 focus:ring-[#FFA500]'
                  }`}
                required
              />
              <EyeIcon 
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                isOpen={showConfirmPassword}
              />
              {validationErrors.confirmPassword && (
                <p className="text-red-500 text-sm mt-1">{validationErrors.confirmPassword}</p>
              )}
            </div>

            <div className="rounded-xl border border-gray-200 bg-white/60 px-4 py-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    if (validationErrors.acceptedTerms) {
                      setValidationErrors((prev) => {
                        const next = { ...prev };
                        delete next.acceptedTerms;
                        return next;
                      });
                    }
                    setError('');
                  }}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-[#FFA500] focus:ring-[#FFA500]"
                />
                <span className="text-sm text-gray-700 leading-relaxed">
                  I have read and agree to the{' '}
                  <Link
                    to="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#0000FF] hover:underline"
                  >
                    Terms and Conditions
                  </Link>
                  <span className="text-red-500"> *</span>
                </span>
              </label>
              {validationErrors.acceptedTerms && (
                <p className="text-red-500 text-sm mt-2">{validationErrors.acceptedTerms}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || !acceptedTerms}
              className="w-full bg-[#FFA500] text-white py-4 rounded-xl font-semibold text-lg
                hover:bg-[#FF8C00] transition-all disabled:opacity-50 disabled:cursor-not-allowed
                transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <BlueSmokeLoader size={24} text="" className="mr-2" />
                  Creating account...
                </div>
              ) : (
                'Create account'
              )}
            </button>
            
            <div className="text-center text-gray-600 text-lg">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setCurrentView('login');
                  clearMessages();
                }}
                className="text-[#0000FF] hover:underline transition-colors"
              >
                Login
              </button>
            </div>
          </form>
        )}

        {currentView === 'reset' && (
          <div>
            <h2 className="text-2xl font-semibold mb-6">Reset Password</h2>
            <p className="text-lg text-gray-600 mb-8">
              Enter your email address and we'll send you a verification code to reset your password.
            </p>
            <form className="space-y-6" onSubmit={handleResetPassword}>
              <div>
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address*"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                    bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                    validationErrors.email 
                      ? 'border-red-300 focus:ring-red-500' 
                      : 'border-gray-300 focus:ring-[#FFA500]'
                    }`}
                  required
                />
                {validationErrors.email && (
                  <p className="text-red-500 text-sm mt-1">{validationErrors.email}</p>
                )}
              </div>
              
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#FFA500] text-white py-4 rounded-xl font-semibold text-lg
                  hover:bg-[#FF8C00] transition-all disabled:opacity-50 disabled:cursor-not-allowed
                  transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <BlueSmokeLoader size={24} text="" className="mr-2" />
                    Sending...
                  </div>
                ) : (
                  'Send Verification Code'
                )}
              </button>
              
              <div className="text-center text-gray-600 text-lg">
                Remember your password?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('login');
                    clearMessages();
                  }}
                  className="text-[#0000FF] hover:underline transition-colors"
                >
                  Back to login
                </button>
              </div>
            </form>
          </div>
        )}

        {currentView === 'verifyCode' && (
          <div>
            <h2 className="text-2xl font-semibold mb-6">Enter Verification Code</h2>
            <p className="text-lg text-gray-600 mb-8">
              We sent a 6-digit verification code to <strong>{resetEmail}</strong>. Please enter it below.
            </p>
            <form className="space-y-6" onSubmit={handleVerifyCode}>
              <div>
                <input
                  type="text"
                  name="code"
                  placeholder="Enter 6-digit code*"
                  value={formData.code}
                  onChange={handleInputChange}
                  maxLength="6"
                  className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                    bg-transparent text-gray-800 placeholder-gray-500 transition-all text-center text-2xl tracking-widest ${
                    validationErrors.code 
                      ? 'border-red-300 focus:ring-red-500' 
                      : 'border-gray-300 focus:ring-[#FFA500]'
                    }`}
                  required
                />
                {validationErrors.code && (
                  <p className="text-red-500 text-sm mt-1">{validationErrors.code}</p>
                )}
              </div>
              
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#FFA500] text-white py-4 rounded-xl font-semibold text-lg
                  hover:bg-[#FF8C00] transition-all disabled:opacity-50 disabled:cursor-not-allowed
                  transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <BlueSmokeLoader size={24} text="" className="mr-2" />
                    Verifying...
                  </div>
                ) : (
                  'Verify Code'
                )}
              </button>
              
              <div className="text-center text-gray-600 text-lg">
                Didn't receive the code?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('reset');
                    clearMessages();
                  }}
                  className="text-[#0000FF] hover:underline transition-colors"
                >
                  Resend Code
                </button>
              </div>
              
              <div className="text-center text-gray-600 text-lg">
                Remember your password?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('login');
                    clearMessages();
                    setResetEmail('');
                  }}
                  className="text-[#0000FF] hover:underline transition-colors"
                >
                  Back to login
                </button>
              </div>
            </form>
          </div>
        )}

        {currentView === 'newPassword' && (
          <div>
            <h2 className="text-2xl font-semibold mb-6">Set New Password</h2>
            <p className="text-lg text-gray-600 mb-8">
              Verification successful! Please enter your new password for <strong>{resetEmail}</strong>.
            </p>
            <form className="space-y-6" onSubmit={handleNewPassword}>
              {/* New Password Field */}
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  name="newPassword"
                  placeholder="New Password*"
                  value={formData.newPassword}
                  onChange={handleInputChange}
                  className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                    bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                    validationErrors.newPassword 
                      ? 'border-red-300 focus:ring-red-500' 
                      : 'border-gray-300 focus:ring-[#FFA500]'
                    }`}
                  required
                />
                <EyeIcon 
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  isOpen={showNewPassword}
                />
                {validationErrors.newPassword && (
                  <p className="text-red-500 text-sm mt-1">{validationErrors.newPassword}</p>
                )}
              </div>

              {/* Confirm New Password Field */}
              <div className="relative">
                <input
                  type={showConfirmNewPassword ? "text" : "password"}
                  name="confirmNewPassword"
                  placeholder="Confirm New Password*"
                  value={formData.confirmNewPassword}
                  onChange={handleInputChange}
                  className={`w-full px-6 py-4 text-lg rounded-xl border focus:outline-none focus:ring-2
                    bg-transparent text-gray-800 placeholder-gray-500 transition-all ${
                    validationErrors.confirmNewPassword 
                      ? 'border-red-300 focus:ring-red-500' 
                      : 'border-gray-300 focus:ring-[#FFA500]'
                    }`}
                  required
                />
                <EyeIcon 
                  onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                  isOpen={showConfirmNewPassword}
                />
                {validationErrors.confirmNewPassword && (
                  <p className="text-red-500 text-sm mt-1">{validationErrors.confirmNewPassword}</p>
                )}
              </div>
              
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#FFA500] text-white py-4 rounded-xl font-semibold text-lg
                  hover:bg-[#FF8C00] transition-all disabled:opacity-50 disabled:cursor-not-allowed
                  transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <BlueSmokeLoader size={24} text="" className="mr-2" />
                    Resetting...
                  </div>
                ) : (
                  'Reset Password'
                )}
              </button>
              
              <div className="text-center text-gray-600 text-lg">
                Remember your password?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('login');
                    clearMessages();
                    setResetToken('');
                  }}
                  className="text-[#0000FF] hover:underline transition-colors"
                >
                  Back to login
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
    </>
  );
};

export default LoginPage;
