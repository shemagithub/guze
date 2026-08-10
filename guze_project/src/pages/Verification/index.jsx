import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCheckCircle } from 'react-icons/fa';
import Logo from '~assets/img/img-guze-menu-logo.png';
import { verifyCode, sendVerificationCode } from '~api/userService.js';
import { useAuth } from '~contexts/AuthContext';
import LoadingScreen from '~components/LoadingScreen';
import BlueSmokeLoader from '~components/BlueSmokeLoader';

const VerificationPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const initialEmail = String(location.state?.email || '').trim().toLowerCase();
  const infoMessage = location.state?.message || '';
  const fromLogin = Boolean(location.state?.fromLogin);
  const fromRegister = Boolean(location.state?.fromRegister);

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [info, setInfo] = useState(infoMessage);
  const [resendLoading, setResendLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(fromLogin ? 0 : 60);
  const [canResend, setCanResend] = useState(fromLogin);
  const autoResendTried = useRef(false);

  useEffect(() => {
    if (isAuthenticated()) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!email) return undefined;

    if (fromLogin && !autoResendTried.current) {
      autoResendTried.current = true;
      (async () => {
        try {
          setResendLoading(true);
          await sendVerificationCode(email);
          setInfo('We sent a fresh verification code to your email. Enter it below to continue.');
          setTimeLeft(60);
          setCanResend(false);
        } catch (err) {
          setError(err.message || 'Could not resend code. You can try again below.');
          setCanResend(true);
        } finally {
          setResendLoading(false);
        }
      })();
    }

    return undefined;
  }, [email, fromLogin]);

  useEffect(() => {
    if (canResend || timeLeft <= 0) return undefined;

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
  }, [canResend, timeLeft]);

  const startResendCooldown = () => {
    setTimeLeft(60);
    setCanResend(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Please enter the email you used to register.');
      return;
    }
    if (!code || code.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await verifyCode(normalizedEmail, code);
      setSuccess(true);

      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: { message: 'Account verified successfully! Please sign in.' },
        });
      }, 1800);
    } catch (err) {
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Please enter your email before requesting a new code.');
      return;
    }

    setResendLoading(true);
    setError('');

    try {
      await sendVerificationCode(normalizedEmail);
      setInfo('A new verification code was sent. Check your inbox (and spam folder).');
      startResendCooldown();
    } catch (err) {
      setError(err.message || 'Failed to resend code.');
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
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Account Verified!</h1>
            <p className="text-gray-600 mb-6">
              Your email is confirmed. You can sign in with your password now.
            </p>
            <LoadingScreen text="Redirecting to login..." size={80} bgClassName="bg-transparent" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#fef8e7] min-h-screen flex flex-col items-center pt-8 px-6 pb-16">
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

      <div className="mb-8">
        <img src={Logo} alt="Guze Logo" className="w-full h-full max-w-[140px]" />
      </div>

      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Verify Your Account</h1>
          <p className="text-lg text-gray-600">
            {fromRegister
              ? 'Finish creating your account by entering the code from your email.'
              : fromLogin
                ? 'Your account is not verified yet. Enter the code to continue signing in.'
                : 'Enter the 6-digit code we emailed you.'}
          </p>
        </div>

        {(info || fromLogin || fromRegister) && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {info ||
              (fromLogin
                ? 'Sign-in blocked until verification is complete.'
                : 'Check your inbox for a message from Guze Kustomz.')}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#FFA500]
                bg-white text-gray-800"
              required
              readOnly={Boolean(initialEmail)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter 6-digit code
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={handleCodeChange}
              placeholder="000000"
              className="w-full px-6 py-4 text-2xl text-center rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#FFA500]
                bg-white text-gray-800 placeholder-gray-400 tracking-widest"
              maxLength={6}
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
            disabled={isLoading || code.length !== 6 || !email.trim()}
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
            <p className="text-gray-600 mb-4">Did not receive the code?</p>
            <button
              type="button"
              onClick={handleResendCode}
              disabled={!canResend || resendLoading || !email.trim()}
              className="text-[#0000FF] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {resendLoading ? 'Sending...' : canResend ? 'Resend Code' : `Resend in ${timeLeft}s`}
            </button>
          </div>

          <p className="text-center text-sm text-gray-500">
            Already verified?{' '}
            <Link to="/login" className="font-medium text-[#FFA500] hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default VerificationPage;
