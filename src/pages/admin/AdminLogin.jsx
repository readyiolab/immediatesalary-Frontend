import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setAdmin } from '@/store/slices/adminAuthSlice';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminAPI } from '@/lib/api';
import { getApiErrorMessage, validateEmail, validateRequired } from '@/lib/apiErrorMessage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { adminHomePath } from '@/config/adminNavigation';

export default function AdminLogin() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { adminLogin } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const [step, setStep] = useState('password');
  const [scopeToken, setScopeToken] = useState('');
  const [methods, setMethods] = useState(['totp']);
  const [otp, setOtp] = useState('');
  const [otpMethod, setOtpMethod] = useState('totp');
  const [qrCode, setQrCode] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [pendingAdmin, setPendingAdmin] = useState(null);
  const [error, setError] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'elsewhere') {
      return 'You were logged out because this admin account was signed in elsewhere.';
    }
    if (params.get('error') === 'forbidden') {
      return 'Your session expired or you were signed out. Please sign in again with your admin account.';
    }
    return '';
  });

  const validateForm = () => {
    const next = {};
    const emailError = validateEmail(email);
    const passwordError = validateRequired(password, 'password');
    if (emailError) next.email = emailError;
    if (passwordError) next.password = passwordError;
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const finishLogin = (adminData) => {
    adminLogin(adminData);
    dispatch(setAdmin(adminData));
    navigate(adminHomePath(adminData.role_code || adminData.role));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;

    const normalizedEmail = email.trim().toLowerCase();
    setLoading(true);

    try {
      const response = await adminAPI.adminLogin({ email: normalizedEmail, password });
      if (response.status !== 1) {
        setError(response.message || 'Sign in failed. Please check your credentials and try again.');
        return;
      }
      const data = response.data || {};
      if (data.step === 'enroll') {
        setScopeToken(data.enrollmentToken);
        setMethods(data.methods || ['totp']);
        setStep('enroll');
        const setup = await adminAPI.adminStart2FA(data.enrollmentToken);
        if (setup.status === 1) {
          setQrCode(setup.data?.qrCode || '');
          setManualKey(setup.data?.manualKey || '');
        }
        return;
      }
      if (data.step === 'challenge') {
        setScopeToken(data.challengeToken);
        setMethods(data.methods || ['totp']);
        setStep('challenge');
        return;
      }
      finishLogin(data.admin || { role: 'admin' });
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Incorrect email or password. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e, codeOverride = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (loading) return;
    const code = String(codeOverride ?? otp).replace(/\s/g, '').trim();
    if (!code || (otpMethod === 'totp' && code.length < 6)) return;

    setError('');
    setLoading(true);
    try {
      const response = step === 'enroll'
        ? await adminAPI.adminConfirm2FA(scopeToken, code)
        : await adminAPI.adminVerify2FA(scopeToken, code, otpMethod);
      if (response.status !== 1) {
        setError(response.message || 'That code was not accepted. Please try again.');
        return;
      }
      if (response.data?.recoveryCodes?.length) {
        setRecoveryCodes(response.data.recoveryCodes);
        setPendingAdmin(response.data.admin || { role: 'admin' });
        setStep('recovery');
        return;
      }
      finishLogin(response.data.admin || { role: 'admin' });
    } catch (err) {
      setError(getApiErrorMessage(err, 'That code was not accepted. Please check the code in your Google Authenticator app.'));
    } finally {
      setLoading(false);
    }
  };

  const onOtpChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(val);
    if (error) setError('');
    if (val.length === 6 && !loading) {
      handleVerify(null, val);
    }
  };

  const inputClass = (key) =>
    cn(
      'h-12 rounded-lg border px-4 text-sm font-medium transition-all shadow-none',
      'bg-slate-50/50 focus-visible:bg-white focus-visible:ring-2',
      fieldErrors[key]
        ? 'border-red-300 bg-red-50/50 focus-visible:ring-red-200 focus-visible:border-red-400'
        : 'border-slate-200 focus-visible:border-[#222222] focus-visible:ring-[#222222]/20'
    );

  return (
    <div className="h-screen min-h-screen w-full bg-gradient-to-br from-[#F7F4EF] via-[#FAF8F3] to-[#FBF6E8] flex items-center justify-center p-3 sm:p-4 font-sans relative overflow-x-hidden overflow-y-auto lg:overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#FFD56B]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#FFF6D9]/40 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-[420px] z-10 my-auto">
        <div className="w-full bg-white rounded-xl px-6 py-6 sm:px-8 sm:py-7 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.08)] border border-slate-100/90 relative">
          <div className="flex flex-col items-center text-center mb-3">
            <img src="/logo.png" alt="Immediate Salary" className="h-14 sm:h-16 w-auto max-w-[200px] object-contain" />
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Admin Portal
            </span>
          </div>

          <div className="text-center mb-4">
            <h1 className="text-xl sm:text-2xl font-bold text-[#222222] tracking-tight">Welcome Back</h1>
            <p className="text-xs text-slate-500 mt-1 font-normal">
              Login to your admin account to get started.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <p className="leading-snug">{error}</p>
            </div>
          )}

          {step === 'password' && (
          <form onSubmit={handleLogin} className="space-y-3.5" noValidate>
            <div className="space-y-1">
              <label htmlFor="admin-email" className="text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  if (error) setError('');
                }}
                placeholder="admin@immediatesalary.com"
                disabled={loading}
                className={inputClass('email')}
              />
              {fieldErrors.email && (
                <p className="text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="admin-password" className="text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  disabled={loading}
                  className={cn(inputClass('password'), 'pr-12')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 transition-colors rounded-lg hover:bg-slate-100"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-lg bg-[#222222] hover:bg-[#111111] active:scale-[0.99] text-white text-xs font-semibold transition-all shadow-md shadow-[#222222]/20 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
                </>
              )}
            </Button>
          </form>
          )}

          {(step === 'enroll' || step === 'challenge') && (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="text-center">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  {step === 'enroll' ? 'Set Up Authenticator' : 'Two-Factor Authentication'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {step === 'enroll'
                    ? 'Scan the QR code in Google Authenticator, then enter the 6-digit code.'
                    : 'Enter the 6-digit code from your Google Authenticator app.'}
                </p>
              </div>

              {qrCode ? (
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex flex-col items-center">
                  <img src={qrCode} alt="Authenticator QR code" className="mx-auto h-36 w-36 rounded-lg bg-white p-2 shadow-2xs" />
                  {manualKey ? (
                    <div className="mt-2.5 w-full text-center">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Manual Entry Key</span>
                      <p className="mt-0.5 select-all break-all rounded-md bg-white border border-slate-200 px-2 py-1 font-mono text-xs font-semibold text-slate-800">
                        {manualKey}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label htmlFor="otp-code-input" className="text-xs font-semibold text-slate-700 block text-center">
                  6-Digit Verification Code
                </label>
                <Input
                  id="otp-code-input"
                  value={otp}
                  onChange={onOtpChange}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  placeholder="000000"
                  disabled={loading}
                  className="h-12 text-center text-xl font-bold font-mono tracking-[0.35em] bg-slate-50/50 focus-visible:bg-white rounded-lg border-slate-200 focus-visible:border-[#222222] focus-visible:ring-[#222222]/20"
                />
              </div>

              <Button
                type="submit"
                disabled={loading || otp.length < 6}
                className="h-11 w-full rounded-lg bg-[#222222] hover:bg-[#111111] text-white text-xs font-semibold transition-all shadow-md shadow-[#222222]/20 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying Authenticator Code…
                  </>
                ) : (
                  <>
                    Verify & Sign In
                    <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
                  </>
                )}
              </Button>

              {methods.includes('email') && step === 'challenge' ? (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 underline transition-colors"
                    onClick={async () => {
                      setOtpMethod('email');
                      try {
                        await adminAPI.adminSendStaffEmailOtp(scopeToken);
                      } catch {
                        setError('Could not send the email code.');
                      }
                    }}
                  >
                    Email me a verification code instead
                  </button>
                </div>
              ) : null}
            </form>
          )}

          {step === 'recovery' && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">Save these recovery codes</h2>
              <p className="text-xs text-slate-500">They are shown once. Each code works a single time.</p>
              <ul className="rounded-md bg-slate-50 p-3 font-mono text-sm text-slate-800">
                {recoveryCodes.map((code) => <li key={code}>{code}</li>)}
              </ul>
              <Button type="button" className="h-12 w-full bg-[#222222] text-white" onClick={() => finishLogin(pendingAdmin || { role: 'admin' })}>
                I have saved them
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
