import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Checkbox } from '@/components/ui/checkbox';
import { getApiErrorMessage } from '@/lib/apiErrorMessage';
import { cn } from '@/lib/utils';
import {
  Smartphone,
  Mail,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  parseUtmFromSearch,
  persistUtmAttribution,
  readUtmAttribution,
  utmRegisterPayload,
} from '@/lib/utils/cmUtm';
import {
  getOrCreateReferralVisitId,
  hasLoggedReferralClick,
  isEmployeeReferralUtm,
  markReferralClickLogged,
} from '@/lib/utils/employeeReferralUtm';
import apiClient from '@/lib/api/config';

const MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** When false, login is email-OTP only (SMS/DLT unavailable). */
const AUTH_SMS_OTP_ENABLED = import.meta.env.VITE_AUTH_SMS_OTP_ENABLED === 'true';

function StatusBanner({ type, message }) {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium',
        isError
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      )}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      )}
      <p className="leading-snug">{message}</p>
    </div>
  );
}

function otpDeliveryLabel(channel) {
  if (channel === 'whatsapp') return 'WhatsApp';
  if (channel === 'email') return 'email';
  return 'SMS';
}

function isSmsUnavailableError(err) {
  if (!err) return false;
  const code = err.errors?.code || err.code;
  if (code === 'SMS_UNAVAILABLE') return true;
  const status = err.status ?? err.response?.status;
  const msg = String(
    err.message || err.response?.data?.message || getApiErrorMessage(err, '') || ''
  );
  if (status === 503 && /temporarily unavailable|login.*email/i.test(msg)) return true;
  return /temporarily unavailable/i.test(msg) && /login or register with email/i.test(msg);
}

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const verifyingRef = useRef(false);
  const sendingRef = useRef(false);

  const [authMode, setAuthMode] = useState(AUTH_SMS_OTP_ENABLED ? 'mobile' : 'email'); // 'mobile' | 'email'
  const [step, setStep] = useState('input');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [otp, setOtp] = useState('');
  const [otpStatus, setOtpStatus] = useState('idle');
  const [otpChannel, setOtpChannel] = useState(AUTH_SMS_OTP_ENABLED ? 'sms' : 'email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [timer, setTimer] = useState(0);
  const [otpExpiresIn, setOtpExpiresIn] = useState(120);

  const isEmailMode = authMode === 'email';

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'elsewhere') {
      setError('You were logged out because this account was signed in on another device or browser.');
    }
    const ref = params.get('ref');
    if (ref) setReferralCode(String(ref).trim());

    const utm = parseUtmFromSearch(params);
    if (Object.keys(utm).length) {
      persistUtmAttribution(utm);
    }
    if (isEmployeeReferralUtm(utm)) {
      const campaign = String(utm.utm_campaign || '').trim();
      if (campaign && !hasLoggedReferralClick(campaign)) {
        const sessionKey = getOrCreateReferralVisitId();
        apiClient
          .post('/public/referral/click', { campaignSlug: campaign, sessionKey })
          .then(() => markReferralClickLogged(campaign))
          .catch(() => {
            /* ignore — attribution still works via UTM */
          });
      }
    }
  }, []);

  useEffect(() => {
    if (otpStatus === 'error' && otp.length > 0) setOtpStatus('idle');
  }, [otp, otpStatus]);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const parseRateLimitMessage = (err, fallback) => getApiErrorMessage(err, fallback);

  const cleanMobile = () => String(mobile || '').replace(/\D/g, '').slice(-10);
  const cleanEmail = () => String(email || '').trim().toLowerCase();

  const canSubmitInput = isEmailMode
    ? EMAIL_RE.test(cleanEmail())
    : MOBILE_RE.test(cleanMobile());

  const switchToEmailFallback = () => {
    setAuthMode('email');
    setStep('input');
    setOtp('');
    setOtpStatus('idle');
    setOtpChannel('email');
    setTimer(0);
    setError('');
    setMessage('SMS is temporarily unavailable. Continue with your email.');
  };

  const switchToMobile = () => {
    if (!AUTH_SMS_OTP_ENABLED) return;
    setAuthMode('mobile');
    setStep('input');
    setOtp('');
    setOtpStatus('idle');
    setOtpChannel('sms');
    setTimer(0);
    setError('');
    setMessage('');
  };

  const buildLoginPayload = () => {
    const payload = {
      ...utmRegisterPayload(readUtmAttribution()),
    };
    if (referralCode) payload.referralCode = referralCode;
    if (isEmailMode) payload.email = cleanEmail();
    else payload.mobile = cleanMobile();
    return payload;
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!agreed) {
      setError('Please agree to the Terms and Conditions');
      return;
    }
    if (isEmailMode) {
      if (!EMAIL_RE.test(cleanEmail())) {
        setError('Please enter a valid email address');
        return;
      }
    } else if (!MOBILE_RE.test(cleanMobile())) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    if (sendingRef.current || loading) return;
    sendingRef.current = true;
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await authAPI.login(buildLoginPayload());
      if (response.status === 1) {
        const expires = Number(response.data?.expiresIn) || 120;
        const rawChannel = String(response.data?.channel || '').toLowerCase();
        const channel =
          rawChannel === 'whatsapp'
            ? 'whatsapp'
            : rawChannel === 'email' || isEmailMode
              ? 'email'
              : 'sms';
        setOtpChannel(channel);
        setOtpExpiresIn(expires);
        setMessage(
          response.message || `OTP sent via ${otpDeliveryLabel(channel)}.`
        );
        setStep('otp');
        setOtp('');
        setOtpStatus('idle');
        setTimer(Math.min(60, Math.max(45, Math.floor(expires / 2))));
      }
    } catch (err) {
      if (!isEmailMode && isSmsUnavailableError(err)) {
        switchToEmailFallback();
      } else {
        setError(parseRateLimitMessage(err, 'Failed to send OTP'));
      }
    } finally {
      setLoading(false);
      sendingRef.current = false;
    }
  };

  const handleVerifyOTP = useCallback(
    async (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const otpCode = typeof e === 'string' ? e : otp;
      if (loading || verifyingRef.current || !otpCode || otpCode.length !== 6) return;

      verifyingRef.current = true;
      setLoading(true);
      setError('');
      setOtpStatus('idle');

      try {
        const verifyPayload = isEmailMode
          ? { email: cleanEmail(), otp: otpCode }
          : { mobile: cleanMobile(), otp: otpCode };
        const response = await authAPI.verifyLogin(verifyPayload);

        if (response.status === 1) {
          setOtpStatus('success');
          const user = response.data?.user || response.data;
          if (user?.id) login(user);
          navigate('/dashboard', { replace: true });
          return;
        }
        setOtpStatus('error');
        setError(response.message || 'Verification failed. Please try again.');
      } catch (err) {
        setOtpStatus('error');
        const msg =
          err.message === 'Invalid or expired OTP'
            ? 'Incorrect or expired OTP. Please check and try again.'
            : parseRateLimitMessage(err, 'Invalid OTP');
        setError(msg);
      } finally {
        setLoading(false);
        verifyingRef.current = false;
      }
    },
    [mobile, email, otp, loading, login, navigate, isEmailMode]
  );

  const handleResendOTP = async () => {
    if (timer > 0 || loading || sendingRef.current) return;
    sendingRef.current = true;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const resendPayload = isEmailMode
        ? { email: cleanEmail(), otpType: 'login' }
        : { mobile: cleanMobile(), otpType: 'login' };
      const response = await authAPI.resendOTP(resendPayload);
      if (response.status === 1) {
        const expires = Number(response.data?.expiresIn) || otpExpiresIn || 120;
        const rawChannel = String(response.data?.channel || '').toLowerCase();
        const channel =
          rawChannel === 'whatsapp'
            ? 'whatsapp'
            : rawChannel === 'email' || isEmailMode
              ? 'email'
              : otpChannel;
        setOtpChannel(channel);
        setOtpExpiresIn(expires);
        setMessage(`OTP resent via ${otpDeliveryLabel(channel)}. Use the latest code.`);
        setOtp('');
        setOtpStatus('idle');
        setTimer(Math.min(60, Math.max(45, Math.floor(expires / 2))));
      }
    } catch (err) {
      if (!isEmailMode && isSmsUnavailableError(err)) {
        switchToEmailFallback();
      } else {
        setError(parseRateLimitMessage(err, 'Failed to resend OTP'));
      }
    } finally {
      setLoading(false);
      sendingRef.current = false;
    }
  };

  const contactLabel = isEmailMode ? cleanEmail() : cleanMobile();
  const deliveryName = otpDeliveryLabel(otpChannel);

  return (
    <div className="h-screen min-h-screen w-full bg-gradient-to-br from-[#F7F4EF] via-[#FAF8F3] to-[#FBF6E8] flex items-center justify-center p-3 sm:p-4 md:p-6 font-sans relative overflow-x-hidden overflow-y-auto lg:overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#FFD56B]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#FFF6D9]/40 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-5xl flex items-center justify-center lg:justify-between gap-6 xl:gap-10 z-10 my-auto">
        <div className="hidden lg:flex flex-col items-center justify-center lg:w-1/2 p-2 xl:p-4 relative">
          <div className="relative w-full max-w-[400px] flex flex-col items-center justify-center">
            <div className="absolute w-64 h-64 bg-[#FFD56B]/20 rounded-full blur-3xl pointer-events-none -top-6 left-6" />
            <div className="absolute w-64 h-64 bg-[#FFD56B]/15 rounded-full blur-3xl pointer-events-none -bottom-6 right-6" />

            <div className="relative z-10 flex items-center justify-center">
              <img
                src="/images/customer_login_hero.webp"
                alt="Immediate Salary financial services"
                width={400}
                height={400}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full max-w-[340px] xl:max-w-[380px] h-auto object-contain drop-shadow-xl rounded-2xl"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                }}
              />
            </div>
          </div>
        </div>

        <div className="w-full lg:w-1/2 flex items-center justify-center p-1 sm:p-2">
          <div className="w-full max-w-[420px] bg-white rounded-xl px-6 py-6 sm:px-8 sm:py-6 shadow-[0_15px_40px_-15px_rgba(15,23,42,0.08)] border border-slate-100/90 relative">
            <div className="flex flex-col items-center text-center mb-3">
              <img
                src="/logo.png"
                alt="Immediate Salary"
                className="h-14 sm:h-16 w-auto max-w-[200px] object-contain"
              />
            </div>

            <div className="text-center mb-4">
              <h1 className="text-xl sm:text-2xl font-bold text-[#222222] tracking-tight">Welcome Back</h1>
              <p className="text-xs text-slate-500 mt-1 font-normal">
                {isEmailMode
                  ? 'Login with your email to get started.'
                  : 'Login with your mobile number to get started.'}
              </p>
            </div>

            <StatusBanner type="error" message={error} />
            <StatusBanner type="success" message={message} />

            {step === 'input' ? (
              <form onSubmit={handleSendOTP} className="mt-3 space-y-3.5">
                <div className="space-y-1">
                  <label
                    htmlFor={isEmailMode ? 'email' : 'mobile'}
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {isEmailMode ? 'Email Address' : 'Mobile Number'}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      {isEmailMode ? (
                        <Mail className="h-4 w-4" />
                      ) : (
                        <Smartphone className="h-4 w-4" />
                      )}
                    </div>
                    {isEmailMode ? (
                      <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoFocus
                        className="h-10 pl-10 rounded-lg border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#222222] text-xs font-medium text-slate-900 placeholder:text-slate-400"
                      />
                    ) : (
                      <Input
                        id="mobile"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        maxLength={10}
                        placeholder="Enter 10-digit number"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        required
                        autoFocus
                        className="h-10 pl-10 rounded-lg border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#222222] text-xs font-medium text-slate-900 placeholder:text-slate-400"
                      />
                    )}
                  </div>
                  <p className="text-[10.5px] text-slate-500 flex items-center gap-1.5 pt-0.5">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    {isEmailMode
                      ? 'OTP will be delivered via email'
                      : 'OTP will be delivered via SMS'}
                  </p>
                </div>

                <div className="flex items-start gap-2 pt-0.5">
                  <Checkbox
                    id="terms"
                    checked={agreed}
                    onCheckedChange={setAgreed}
                    className="mt-0.5 h-3.5 w-3.5 border-slate-300 data-[state=checked]:bg-[#222222] data-[state=checked]:border-[#222222]"
                  />
                  <label htmlFor="terms" className="text-[10.5px] leading-relaxed text-slate-500">
                    By continuing, I agree to Immediate Salary{' '}
                    <Link to="/privacy-policy" className="font-semibold text-slate-800 underline hover:text-[#222222]">
                      Privacy Policy
                    </Link>
                    ,{' '}
                    <Link to="/terms-and-conditions" className="font-semibold text-slate-800 underline hover:text-[#222222]">
                      Terms & Conditions
                    </Link>{' '}
                    and{' '}
                    <Link to="/loan-agreement" className="font-semibold text-slate-800 underline hover:text-[#222222]">
                      Declaration & Undertaking Policy
                    </Link>{' '}
                    and receive communication via SMS, E-Mail and WhatsApp.
                  </label>
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full rounded-lg bg-[#222222] hover:bg-[#111111] active:scale-[0.99] text-white text-xs font-semibold transition-all shadow-md shadow-[#222222]/20 flex items-center justify-center gap-2"
                  disabled={loading || !canSubmitInput}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending OTP…
                    </>
                  ) : (
                    <>
                      Get Otp
                      <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
                    </>
                  )}
                </Button>

                {isEmailMode && AUTH_SMS_OTP_ENABLED && (
                  <button
                    type="button"
                    onClick={switchToMobile}
                    className="w-full text-center text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    Use mobile instead
                  </button>
                )}
              </form>
            ) : (
              <div className="mt-3 space-y-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setStep('input');
                    setOtp('');
                    setOtpStatus('idle');
                    setError('');
                    setMessage('');
                  }}
                  className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {isEmailMode ? 'Change email' : 'Change number'}
                </button>

                <div className="text-center space-y-0.5">
                  <h2 className="text-base font-bold text-slate-900">Enter verification code</h2>
                  <p className="text-xs text-slate-500">
                    6-digit OTP sent via {deliveryName} to{' '}
                    <span className="font-semibold text-slate-800 break-all">{contactLabel}</span>
                  </p>
                </div>

                <form onSubmit={handleVerifyOTP} className="space-y-3.5">
                  <div className="flex justify-center my-1">
                    <InputOTP
                      maxLength={6}
                      value={otp}
                      onChange={setOtp}
                      onComplete={handleVerifyOTP}
                      disabled={loading || otpStatus === 'success'}
                    >
                      <InputOTPGroup className="gap-1.5">
                        {[0, 1, 2, 3, 4, 5].map((index) => (
                          <InputOTPSlot
                            key={index}
                            index={index}
                            className={cn(
                              'h-10 w-9 sm:h-11 sm:w-10 rounded-lg border text-base font-bold transition-colors',
                              otpStatus === 'success' &&
                                'border-emerald-500 bg-emerald-50 text-emerald-700',
                              otpStatus === 'error' &&
                                'border-red-400 bg-red-50 text-red-700'
                            )}
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  {otpStatus === 'success' && (
                    <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Verified — redirecting…
                    </div>
                  )}

                  {loading && otpStatus !== 'success' && (
                    <p className="text-center text-xs text-slate-500">Verifying OTP…</p>
                  )}

                  <Button
                    type="submit"
                    className="h-10 w-full rounded-lg bg-[#222222] hover:bg-[#111111] text-white text-xs font-semibold transition-all shadow-md shadow-[#222222]/20 flex items-center justify-center gap-2"
                    disabled={loading || otp.length !== 6 || otpStatus === 'success'}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verifying…
                      </>
                    ) : (
                      <>
                        Verify & Sign In
                        <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
                      </>
                    )}
                  </Button>
                </form>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  {timer > 0 ? (
                    <span className="text-slate-400">Resend in {formatTime(timer)}</span>
                  ) : (
                    <button
                      type="button"
                      className="font-semibold text-[#222222] hover:underline disabled:opacity-50"
                      onClick={handleResendOTP}
                      disabled={loading}
                    >
                      Resend OTP
                    </button>
                  )}
                  <span className="text-slate-400">
                    Valid for {Math.max(1, Math.ceil(otpExpiresIn / 60))} min
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
