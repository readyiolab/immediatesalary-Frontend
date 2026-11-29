import { useState } from 'react';
import { loanAPI, utilityAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { FieldWrapper } from '@/components/ui/FieldWrapper';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

export default function EligibilitySheet({ open, onOpenChange, onEligible }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [eligibilityResult, setEligibilityResult] = useState(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [formData, setFormData] = useState({
    pancard: '',
    dob: '',
    gender: 'male',
    personalEmail: '',
    employmentType: 'salaried',
    companyName: '',
    companyType: '',
    currentJobJoiningDate: '',
    workExperienceStartDate: '',
    nextSalaryDate: '',
    netMonthlyIncome: '',
    pincode: '',
    state: '',
    city: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePincodeChange = async (value) => {
    setFormData(prev => ({ ...prev, pincode: value, state: '', city: '' }));
    
    if (value.length === 6) {
      setPincodeLoading(true);
      try {
        const response = await utilityAPI.getPincodeDetails(value);
        if (response.status === 1 && response.data) {
          setFormData(prev => ({
            ...prev,
            state: response.data.state || '',
            city: response.data.city || '',
          }));
        }
      } catch (err) {
        console.error('Failed to fetch pincode details:', err);
      } finally {
        setPincodeLoading(false);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setEligibilityResult(null);

    try {
      const data = {
        ...formData,
        netMonthlyIncome: parseFloat(formData.netMonthlyIncome),
      };

      const response = await loanAPI.checkEligibility(data);
      if (response.status === 1) {
        setEligibilityResult({
          eligible: true,
          ...response.data,
        });
        // Call callback if eligible
        if (onEligible) {
          onEligible(response.data);
        }
      }
    } catch (err) {
      setEligibilityResult({
        eligible: false,
        reason: err.message || 'Not eligible',
      });
      setError(err.message || 'Failed to check eligibility');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      pancard: '',
      dob: '',
      gender: 'male',
      personalEmail: '',
      employmentType: 'salaried',
      companyName: '',
      companyType: '',
      currentJobJoiningDate: '',
      workExperienceStartDate: '',
      nextSalaryDate: '',
      netMonthlyIncome: '',
      pincode: '',
      state: '',
      city: '',
    });
    setEligibilityResult(null);
    setError('');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] overflow-y-auto border-t-2 border-black dark:border-white">
        <SheetHeader className="border-b-2 border-black dark:border-white pb-4 mb-6">
          <SheetTitle className="text-2xl font-bold text-black dark:text-white">
            Check Loan Eligibility
          </SheetTitle>
          <SheetDescription className="text-gray-600 dark:text-gray-400">
            Fill in your details to check if you're eligible for a loan
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6">
          {error && !eligibilityResult && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {eligibilityResult ? (
            <div className="space-y-6">
              {/* Eligibility Result */}
              <div className={`p-8 rounded-lg border-4 ${
                eligibilityResult.eligible
                  ? 'bg-white dark:bg-black border-black dark:border-white'
                  : 'bg-white dark:bg-black border-black dark:border-white'
              }`}>
                <div className="text-center mb-6">
                  {eligibilityResult.eligible ? (
                    <div className="w-24 h-24 rounded-full bg-black dark:bg-white flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-16 h-16 text-white dark:text-black" />
                    </div>
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-black dark:bg-white flex items-center justify-center mx-auto mb-4">
                      <XCircle className="w-16 h-16 text-white dark:text-black" />
                    </div>
                  )}
                  <div className="mb-4">
                    <div className="inline-block px-6 py-2 bg-black dark:bg-white text-white dark:text-black rounded-full mb-2">
                      <span className="text-lg font-bold">
                        {eligibilityResult.eligible ? 'TRUE' : 'FALSE'}
                      </span>
                    </div>
                    <h3 className={`text-4xl font-bold mt-2 ${
                      eligibilityResult.eligible 
                        ? 'text-black dark:text-white' 
                        : 'text-black dark:text-white'
                    }`}>
                      {eligibilityResult.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}
                    </h3>
                    <p className="text-base text-gray-600 dark:text-gray-400 mt-3">
                      {eligibilityResult.eligible
                        ? 'Congratulations! You are eligible for a loan.'
                        : eligibilityResult.reason || 'You are not eligible at this time.'}
                    </p>
                  </div>
                </div>

                {eligibilityResult.eligible && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div className="bg-black text-white dark:bg-white dark:text-black p-6 rounded-lg border-2 border-black dark:border-white">
                      <p className="text-sm opacity-80 mb-2">Max Loan Amount</p>
                      <p className="text-3xl font-bold">
                        ₹{eligibilityResult.maxLoanAmount?.toLocaleString() || 'N/A'}
                      </p>
                    </div>
                    <div className="bg-white text-black dark:bg-black dark:text-white p-6 rounded-lg border-2 border-black dark:border-white">
                      <p className="text-sm opacity-70 mb-2">Max Tenure</p>
                      <p className="text-3xl font-bold">
                        {eligibilityResult.maxTenureDays || 'N/A'} days
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-4 pt-4 border-t-2 border-black dark:border-white">
                <Button
                  variant="outline"
                  onClick={handleReset}
                  className="flex-1 border-black dark:border-white text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black"
                >
                  Check Again
                </Button>
                {eligibilityResult.eligible && (
                  <Button
                    onClick={() => {
                      onOpenChange(false);
                      if (onEligible) {
                        onEligible(eligibilityResult);
                      }
                    }}
                    className="flex-1 bg-black text-white dark:bg-white dark:text-black hover:opacity-90"
                  >
                    Continue <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldWrapper label="PAN Card" required>
                  <Input
                    name="pancard"
                    value={formData.pancard}
                    onChange={handleChange}
                    placeholder="ABCDE1234F"
                    required
                    maxLength={10}
                    className="uppercase"
                  />
                </FieldWrapper>

                <FieldWrapper label="Date of Birth" required>
                  <Input
                    name="dob"
                    type="date"
                    value={formData.dob}
                    onChange={handleChange}
                    required
                  />
                </FieldWrapper>

                <FieldWrapper label="Gender" required>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-gray-800"
                    required
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </FieldWrapper>

                <FieldWrapper label="Personal Email">
                  <Input
                    name="personalEmail"
                    type="email"
                    value={formData.personalEmail}
                    onChange={handleChange}
                    placeholder="user@example.com"
                  />
                </FieldWrapper>

                <FieldWrapper label="Employment Type" required>
                  <select
                    name="employmentType"
                    value="salaried"
                    disabled
                    onChange={handleChange}
                    className="w-full px-3 py-2 border rounded-md bg-zinc-50 dark:bg-gray-800"
                    required
                  >
                    <option value="salaried">Salaried</option>
                  </select>
                </FieldWrapper>

                <FieldWrapper label="Company Name" required>
                  <Input
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    required
                  />
                </FieldWrapper>

                <FieldWrapper label="Company Type">
                  <select
                    name="companyType"
                    value={formData.companyType}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border rounded-md bg-white dark:bg-gray-800"
                  >
                    <option value="">Select Company Type</option>
                    <option value="Private Limited">Private Limited</option>
                    <option value="Public Limited">Public Limited</option>
                    <option value="Government">Government</option>
                    <option value="PSU">PSU</option>
                    <option value="MNC">MNC</option>
                    <option value="Startup">Startup</option>
                  </select>
                </FieldWrapper>

                <FieldWrapper label="Current Job Joining Date">
                  <Input
                    name="currentJobJoiningDate"
                    type="date"
                    value={formData.currentJobJoiningDate}
                    onChange={handleChange}
                  />
                </FieldWrapper>

                <FieldWrapper label="Work Experience Start Date">
                  <Input
                    name="workExperienceStartDate"
                    type="date"
                    value={formData.workExperienceStartDate}
                    onChange={handleChange}
                  />
                </FieldWrapper>

                <FieldWrapper label="Next Salary Date" required>
                  <Input
                    name="nextSalaryDate"
                    type="date"
                    value={formData.nextSalaryDate}
                    onChange={handleChange}
                    required
                  />
                </FieldWrapper>

                <FieldWrapper label="Net Monthly Income (₹)" required>
                  <Input
                    name="netMonthlyIncome"
                    type="number"
                    value={formData.netMonthlyIncome}
                    onChange={handleChange}
                    required
                    min="0"
                    placeholder="50000"
                  />
                </FieldWrapper>

                <FieldWrapper label="Pin Code" required>
                  <div className="relative">
                    <Input
                      name="pincode"
                      value={formData.pincode}
                      onChange={(e) => handlePincodeChange(e.target.value.replace(/\D/g, ''))}
                      placeholder="110001"
                      required
                      maxLength={6}
                    />
                    {pincodeLoading && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <Spinner className="size-4" />
                      </div>
                    )}
                  </div>
                </FieldWrapper>

                <FieldWrapper label="State">
                  <Input
                    name="state"
                    value={formData.state}
                    readOnly
                    placeholder="Auto-filled from pincode"
                    className="bg-gray-50 dark:bg-gray-900"
                  />
                </FieldWrapper>

                <FieldWrapper label="City">
                  <Input
                    name="city"
                    value={formData.city}
                    readOnly
                    placeholder="Auto-filled from pincode"
                    className="bg-gray-50 dark:bg-gray-900"
                  />
                </FieldWrapper>
              </div>

              <div className="flex gap-4 pt-6 border-t-2 border-black dark:border-white">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="flex-1 border-black dark:border-white text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={loading}
                  loading={loading}
                  className="flex-1 bg-black text-white dark:bg-white dark:text-black hover:opacity-90"
                >
                  Check Eligibility
                </Button>
              </div>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
