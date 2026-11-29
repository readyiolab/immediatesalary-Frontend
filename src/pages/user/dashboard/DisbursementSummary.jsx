import { Building2 } from "lucide-react";
import { customerUi } from "@/config/customerUiTokens";

// Extracted outside Dashboard to prevent re-creation on every render
const DisbursementSummary = ({ application }) => {
  if (!application) return null;
  const amount = application.approved_amount || application.principal_amount;
  const bankDetails = application.bank_details || application.bankSummary;
  const maskedAccount =
    bankDetails?.account_number_masked ||
    (bankDetails?.account_number ? `XXXX${String(bankDetails.account_number).slice(-4)}` : null) ||
    '—';

  return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col">
              <p className={customerUi.label}>Approved loan amount</p>
              <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-xs font-medium text-slate-400">₹</span>
                  <p className="text-lg font-semibold text-slate-900 tracking-tight tabular-nums">
                    {parseFloat(amount || 0).toLocaleString('en-IN')}
                  </p>
              </div>
          </div>
          <div className="flex flex-col">
              <p className={customerUi.label}>Destination bank account</p>
              <div className="flex items-center gap-2 mt-0.5">
                  <div className="w-7 h-7 bg-slate-100 text-slate-600 rounded-md flex items-center justify-center shrink-0">
                      <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                      <p className="text-sm font-semibold text-slate-800 leading-none">
                        {bankDetails?.bank_name || 'Bank account'}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium tabular-nums mt-1">
                        {maskedAccount}
                      </p>
                  </div>
              </div>
          </div>
      </div>
  );
};

export default DisbursementSummary;
