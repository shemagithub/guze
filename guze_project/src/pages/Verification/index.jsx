import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCheckCircle } from 'react-icons/fa';
import Logo from '~assets/img/img-guze-menu-logo.png';
import { verifyCode, sendVerificationCode } from '~api/userService.js';
import { useAuth } from '~contexts/AuthContext';
import LoadingScreen from '~components/LoadingScreen';
import BlueSmokeLoader from '~components/BlueSmokeLoader';

const VerificationPage = () => {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const email = location.state?.email;

  useEffect(() => {
    if (!email) {
      navigate('/login');
      return;
    }

    // Redirect if already authenticated
    if (isAuthenticated()) {
      navigate('/');
      return;
    }

    // Start countdown timer
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [email, navigate, isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code || code.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await verifyCode(email, code);
      setSuccess(true);
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate('/login', { 
          state: { message: 'Account verified successfully! Please login.' }
        });
      }, 2000);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResendLoading(true);
    setError('');

    try {
      await sendVerificationCode(email);
      setTimeLeft(60);
      setCanResend(false);
      
      // Restart countdown
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      setError(error.message);
    } finally {
      setResendLoading(false);
    }
  };

  const handleCodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(value);
    setError('');
  };

  if (success) {
    return (
      <div className="bg-[#fef8e7] min-h-screen flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-md text-center">
          <div className="mb-8">
            <img src={Logo} alt="Guze Logo" className="w-32 h-32 mx-auto" />
          </div>
          
          <div className="bg-white rounded-2xl p-8 shadow-lg">
            <FaCheckCircle className="w-16 h-16 text-green-500 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Account Verified!
            </h1>
            <p className="text-gray-600 mb-6">
              Your account has been successfully verified. You will be redirected to the login page shortly.
            </p>
            <LoadingScreen text="Redirecting to login..." size={80} bgClassName="bg-transparent" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#fef8e7] min-h-screen flex flex-col items-center pt-8 px-6">
      {/* Back Button */}
      <div className="w-full max-w-2xl">
        <Link 
          to="/login" 
          className="inline-flex items-center justify-center w-12 h-12 rounded-full 
            bg-white shadow-md hover:shadow-lg transition-all mb-12
            border-2 border-black/20 hover:border-black/30"
        >
          <FaArrowLeft className="text-2xl text-gray-800" />
        </Link>
      </div>

      {/* Logo */}
      <div className="mb-8">
        <img src={Logo} alt="Guze Logo" className="w-full h-full" />
      </div>

      {/* Verification Form */}
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Verify Your Account
          </h1>
          <p className="text-lg text-gray-600">
            We sent a verification code to
          </p>
          <p className="text-lg font-semibold text-[#FFA500]">
            {email}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter 6-digit code
            </label>
            <input
              type="text"
              value={code}
              onChange={handleCodeChange}
              placeholder="000000"
              className="w-full px-6 py-4 text-2xl text-center rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#FFA500]
                bg-transparent text-gray-800 placeholder-gray-400 tracking-widest"
              maxLength="6"
              required
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || code.length !== 6}
            className="w-full bg-[#FFA500] text-white py-4 rounded-xl font-semibold text-lg
              hover:bg-[#FF8C00] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="flex items-center justify-center">
                <BlueSmokeLoader size={24} text="" className="mr-2" />
                Verifying...
              </div>
            ) : (
              'Verify Account'
            )}
          </button>

          <div className="text-center">
            <p className="text-gray-600 mb-4">
              Did not receive the code?
            </p>
            <button
              type="button"
              onClick={handleResendCode}
              disabled={!canResend || resendLoading}
              className="text-[#0000FF] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {resendLoading ? (
                'Sending...'
              ) : canResend ? (
                'Resend Code'
              ) : (
                `Resend in ${timeLeft}s`
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VerificationPage;
