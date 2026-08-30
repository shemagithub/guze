import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { resendAdminLoginCode, verifyAdminLogin } from '../api/adminUsers';
import { getPendingAdminToken, clearPendingAdminToken } from '../utils/auth';
import { useCompanySettings } from '../context/CompanySettingsContext';

const AdminVerifyComponent = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useCompanySettings();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string>(
    location.state?.message ||
      'Enter the 6-digit code sent to the authorized admin email to continue.'
  );
  const [timeLeft, setTimeLeft] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const verifyEmail =
    location.state?.verifyEmail || 'r***@gmail.com';
  const adminEmail = location.state?.adminEmail || '';
  const autoSentRef = useRef(false);

  useEffect(() => {
    if (!getPendingAdminToken()) {
      navigate('/login', {
        replace: true,
        state: { msg: 'Please log in to continue verification.' },
      });
    }
  }, [navigate]);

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

  useEffect(() => {
    if (autoSentRef.current) return;
    autoSentRef.current = true;
    setInfo(`A verification code was sent to ${verifyEmail}.`);
  }, [verifyEmail]);

  const handleVerify = async () => {
    const normalized = code.trim().replace(/\D/g, '');
    if (normalized.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await verifyAdminLogin(normalized);
      await refresh();
      navigate('/', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    setError(null);
    try {
      const data = await resendAdminLoginCode();
      setInfo(`A new code was sent to ${data.verifyEmail || verifyEmail}.`);
      setTimeLeft(60);
      setCanResend(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to resend code');
    } finally {
      setResendLoading(false);
    }
  };

  const handleBackToLogin = () => {
    clearPendingAdminToken();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex w-full max-w-[420px] flex-col items-center gap-8 px-6">
      <div className="text-center">
        <h1 className="font-brand text-2xl font-bold tracking-wide text-white">
          VERIFY IT&apos;S YOU
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/75">
          For security, admin access requires a verification code sent to{' '}
          <span className="font-semibold text-white">{verifyEmail}</span>.
        </p>
        {adminEmail ? (
          <p className="mt-2 text-xs text-white/55">Signing in as {adminEmail}</p>
        ) : null}
      </div>

      <div className="w-full rounded-2xl border border-white/10 bg-white/10 p-4 text-center text-sm text-white/80">
        {info}
      </div>

      <div className="flex w-full flex-col gap-5">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleVerify();
          }}
          placeholder="Enter 6-digit code"
          className="h-12 w-full rounded-full bg-white/15 px-5 text-center text-lg tracking-[0.35em] text-white placeholder:text-sm placeholder:tracking-normal placeholder:text-white/40 focus:outline-none"
          autoComplete="one-time-code"
        />
      </div>

      {error && <p className="w-full text-center text-sm text-red-400">{error}</p>}

      <button
        type="button"
        disabled={loading}
        onClick={() => void handleVerify()}
        className="h-12 w-full rounded-full bg-white font-brand text-sm font-bold tracking-widest text-primary transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? 'VERIFYING...' : 'VERIFY & CONTINUE'}
      </button>

      <div className="flex w-full flex-col items-center gap-3 text-sm">
        <button
          type="button"
          disabled={!canResend || resendLoading}
          onClick={() => void handleResend()}
          className="font-medium text-white/85 transition-opacity hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {resendLoading
            ? 'Sending new code...'
            : canResend
              ? 'Resend code'
              : `Resend code in ${timeLeft}s`}
        </button>
        <button
          type="button"
          onClick={handleBackToLogin}
          className="text-white/60 transition-colors hover:text-white"
        >
          Back to login
        </button>
      </div>
    </div>
  );
};

export default AdminVerifyComponent;
