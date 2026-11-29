import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { ArrowLeft, Check } from 'lucide-react';
import { getApiErrorMessage, validateEmail, validateIndianMobile, validatePassword } from '@/lib/apiErrorMessage';

export default function AdminRegister() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'mobile') {
      setFormData(prev => ({ ...prev, [name]: value.replace(/\D/g, '').slice(0, 10) }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const validateForm = () => {
    const name = formData.fullName.trim();
    if (!name || name.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return false;
    }
    const emailErr = validateEmail(formData.email);
    if (emailErr) {
      setError(emailErr);
      return false;
    }
    const mobileErr = validateIndianMobile(formData.mobile, { required: true });
    if (mobileErr) {
      setError(mobileErr);
      return false;
    }
    const passErr = validatePassword(formData.password, { minLength: 8 });
    if (passErr) {
      setError(passErr);
      return false;
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(formData.password)) {
      setError('Password must include uppercase, lowercase, a number, and a special character (@$!%*?&).');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please re-enter the same password.');
      return false;
    }
    return true;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    setError('');

    try {
      const response = await adminAPI.adminRegister({
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        mobile: formData.mobile,
        password: formData.password
      });
      
      if (response.status === 1) {
        setSuccess(true);
      } else {
        setError(response.message || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please check your details and try again.'));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-black p-4">
        <div className="w-full max-w-2xl">
          <Card className="shadow-2xl border-0 bg-white">
            <CardContent className="pt-8 pb-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Registration Successful!
                </h3>
                <p className="text-gray-600 mb-6">
                  Your admin account has been created. You can now login with your credentials.
                </p>
                <Button
                  onClick={() => navigate('/admin/login')}
                  className="w-full bg-black hover:bg-gray-800 h-11 text-white"
                >
                  Go to Login
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      {/* LEFT - IMAGE / BRANDING (same style as login) */}
      <div className="relative hidden md:flex flex-col justify-between bg-gradient-to-br from-gray-950 via-black to-gray-900 p-4 text-white">
        <div className="absolute inset-0 bg-black/40" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-white p-2">
              <img src="/logo.png" alt="Immediate Salary" className="h-16 w-auto max-w-[200px] object-contain" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Portal</h1>
          </div>
        </div>

        <div className="relative z-10 space-y-4 max-w-2xl">
          <h2 className="text-4xl font-bold">Join Admin Team</h2>
          <p className="text-lg text-gray-300">
            Create your admin account to manage loans, users, and platform settings securely.
          </p>
        </div>

        <div className="relative z-10 text-sm font-medium text-gray-600">
          Secure & Encrypted
        </div>
      </div>

      {/* RIGHT - FORM */}
      <div className="flex items-center justify-center p-4 md:p-12 bg-white">
        <div className="w-full max-w-2xl space-y-5">
          <div className="md:hidden mb-8">
            <button
              onClick={() => navigate('/admin/login')}
              className="flex items-center gap-2 text-gray-600 hover:text-black"
            >
              ← Back to Login
            </button>
          </div>

          <div>
            <h1 className="text-3xl font-bold text-gray-900">Create Admin Account</h1>
            <p className="mt-2 text-gray-600">Fill in your details to get started</p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            {/* Full Name */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Full Name *</label>
              <Input
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="John Doe"
                disabled={loading}
                className="h-12"
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Email Address *</label>
              <Input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="admin@company.com"
                disabled={loading}
                className="h-12"
              />
            </div>

            {/* Mobile with +91 prefix */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Mobile Number *</label>
              <div className="flex">
                <span className="inline-flex h-12 w-14 shrink-0 items-center justify-center rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-600 font-medium">
                  +91
                </span>
                <Input
                  type="tel"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleInputChange}
                  placeholder="9876543210"
                  className="rounded-l-none h-12"
                  maxLength={10}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password & Confirm */}
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Password *</label>
                <Input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Min 8 characters"
                  disabled={loading}
                  className="h-12"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Confirm Password *</label>
                <Input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Re-enter password"
                  disabled={loading}
                  className="h-12"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-black hover:bg-gray-900 text-white text-base font-medium mt-2"
            >
              {loading ? (
                <>
                  <Spinner className="mr-2 h-5 w-5" />
                  Creating Account...
                </>
              ) : (
                'Create Admin Account'
              )}
            </Button>
          </form>

          <div className="text-center text-sm text-gray-600">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              className="font-semibold text-black hover:underline"
            >
              Login here
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}