import { useState, useMemo } from 'react';
import { Calculator, IndianRupee, Calendar, Percent, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function EMICalculator({ className }) {
  const [amount, setAmount] = useState(10000);
  const [tenure, setTenure] = useState(30);
  const [rate, setRate] = useState(1);

  const calculation = useMemo(() => {
    const principal = amount;
    const dailyRate = rate / 100;
    const totalInterest = principal * dailyRate * tenure;
    const totalPayable = principal + totalInterest;
    const monthlyEquivalent = tenure >= 30 ? totalPayable / Math.ceil(tenure / 30) : totalPayable;

    return {
      principal,
      totalInterest: Math.round(totalInterest),
      totalPayable: Math.round(totalPayable),
      monthlyEquivalent: Math.round(monthlyEquivalent),
      dailyInterest: Math.round(principal * dailyRate),
    };
  }, [amount, tenure, rate]);

  const interestPercent = calculation.totalPayable > 0 
    ? Math.round((calculation.totalInterest / calculation.totalPayable) * 100) 
    : 0;

  return (
    <div className={cn("bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden", className)}>
      {/* Header */}
      <div className="p-5 border-b border-gray-50 flex items-center gap-3">
        <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg shadow-lg shadow-blue-200">
          <Calculator className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="font-bold text-gray-900 tracking-tight">EMI Calculator</h3>
          <p className="text-[11px] text-gray-400 font-medium">Estimate your loan cost</p>
        </div>
      </div>

      {/* Sliders */}
      <div className="p-5 space-y-6">
        {/* Loan Amount */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
              <IndianRupee className="w-3.5 h-3.5" /> Loan Amount
            </label>
            <span className="text-sm font-bold text-gray-900 bg-gray-50 px-3 py-1 rounded-lg border border-gray-100">
              ₹{amount.toLocaleString('en-IN')}
            </span>
          </div>
          <input
            type="range"
            min="1000"
            max="100000"
            step="1000"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="w-full h-2 bg-gray-100 rounded-full appearance-none cursor-pointer accent-blue-600"
          />
          <div className="flex justify-between text-[10px] font-bold text-gray-300 mt-1.5">
            <span>₹1,000</span>
            <span>₹1,00,000</span>
          </div>
        </div>

        {/* Tenure */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Tenure (Days)
            </label>
            <span className="text-sm font-bold text-gray-900 bg-gray-50 px-3 py-1 rounded-lg border border-gray-100">
              {tenure} days
            </span>
          </div>
          <input
            type="range"
            min="7"
            max="90"
            step="1"
            value={tenure}
            onChange={(e) => setTenure(Number(e.target.value))}
            className="w-full h-2 bg-gray-100 rounded-full appearance-none cursor-pointer accent-indigo-600"
          />
          <div className="flex justify-between text-[10px] font-bold text-gray-300 mt-1.5">
            <span>7 days</span>
            <span>90 days</span>
          </div>
        </div>

        {/* Interest Rate */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5" /> Daily Interest Rate
            </label>
            <span className="text-sm font-bold text-gray-900 bg-gray-50 px-3 py-1 rounded-lg border border-gray-100">
              {rate}%
            </span>
          </div>
          <input
            type="range"
            min="0.1"
            max="3"
            step="0.1"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-full h-2 bg-gray-100 rounded-full appearance-none cursor-pointer accent-emerald-600"
          />
          <div className="flex justify-between text-[10px] font-bold text-gray-300 mt-1.5">
            <span>0.1%</span>
            <span>3%</span>
          </div>
        </div>
      </div>

      {/* Visual Breakdown Bar */}
      <div className="px-5 pb-4">
        <div className="flex rounded-full overflow-hidden h-3 shadow-inner bg-gray-100">
          <div 
            className="bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-500"
            style={{ width: `${100 - interestPercent}%` }}
          />
          <div 
            className="bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
            style={{ width: `${interestPercent}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-[10px] font-bold">
          <span className="text-blue-600 flex items-center gap-1">
            <span className="w-2 h-2 bg-blue-500 rounded-full inline-block" /> Principal ({100 - interestPercent}%)
          </span>
          <span className="text-orange-600 flex items-center gap-1">
            <span className="w-2 h-2 bg-orange-500 rounded-full inline-block" /> Interest ({interestPercent}%)
          </span>
        </div>
      </div>

      {/* Results */}
      <div className="bg-gradient-to-br from-gray-50 to-blue-50/30 border-t border-gray-100 p-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Interest</p>
            <p className="text-lg font-bold text-orange-600">₹{calculation.totalInterest.toLocaleString('en-IN')}</p>
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Daily Interest</p>
            <p className="text-lg font-bold text-gray-700">₹{calculation.dailyInterest.toLocaleString('en-IN')}/day</p>
          </div>
        </div>
        
        <div className="mt-4 p-4 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg text-white shadow-lg shadow-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Total Repayable</p>
              <p className="text-2xl font-bold tracking-tight mt-0.5">₹{calculation.totalPayable.toLocaleString('en-IN')}</p>
            </div>
            <TrendingUp className="w-8 h-8 opacity-30" />
          </div>
        </div>
      </div>
    </div>
  );
}
