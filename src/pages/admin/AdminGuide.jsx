import React from 'react';
import {
  Activity, Video, Users, Banknote, Shield, UserCog, Package,
  AlertTriangle, Headset, BookCheck, History, ServerCrash, Lock, CheckCircle2
} from 'lucide-react';

const GuideCard = ({ icon: Icon, title, description, example, colorClass }) => (
  <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
    <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${colorClass}`}>
      <Icon className="w-6 h-6" />
    </div>
    <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">{title}</h3>
    <p className="text-sm text-gray-600 mb-4 leading-relaxed">{description}</p>
    <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
      <div className="flex items-center gap-2 mb-2">
        <CheckCircle2 className="w-4 h-4 text-green-500" />
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Real-Life Example</span>
      </div>
      <p className="text-sm text-slate-600 italic">"{example}"</p>
    </div>
  </div>
);

export default function AdminGuide() {
  const guides = [
    {
      icon: Activity,
      title: "Applications",
      description: "The control center for reviewing new loan requests. You can see who applied, their credit score, requested amount, and approve or reject them.",
      example: "Rahul wants ₹20,000. He uploads his Aadhaar and PAN. You open All applications, see his documents, check his selfie, and click 'Approve'.",
      colorClass: "bg-blue-100 text-blue-600"
    },
    {
      icon: Video,
      title: "Video Declaration",
      description: "A fraud-prevention tool. Borrowers must record a short video of themselves reading a statement agreeing to the loan terms before money is sent.",
      example: "Just before getting his money, Rahul records his face saying: 'I am Rahul, taking a 20k loan'. An operations admin watches this to verify it's really him, not a scammer.",
      colorClass: "bg-purple-100 text-purple-600"
    },
    {
      icon: Banknote,
      title: "Repayments",
      description: "Tracks all incoming money. Repayments show scheduled EMIs and mark each instalment Paid once collection is verified.",
      example: "Rahul pays his EMI of ₹2,000 via UPI. The Repayment tracker marks his EMI as 'Paid' for ops and the customer app.",
      colorClass: "bg-emerald-100 text-emerald-600"
    },
    {
      icon: AlertTriangle,
      title: "Collections & Overdue",
      description: "Manages borrowers who missed their payment dates. Track Promises to Pay (PTP) and negotiate Settlements for deep defaults.",
      example: "Priya missed her EMI. A telecaller calls her, and she promises to pay on Friday (PTP Logged). If she cannot pay full, a manager might offer a 'Settlement' to close the loan at a discount.",
      colorClass: "bg-orange-100 text-orange-600"
    },
    {
      icon: Headset,
      title: "Case Management (Tickets)",
      description: "An internal ticketing system. Used when a borrower is stuck or a system error occurs, ensuring no issue is forgotten.",
      example: "A customer's e-Sign is failing. Support creates a Case marked 'Critical' and assigns it to IT. IT fixes the code, replies 'Resolved', and closes the ticket.",
      colorClass: "bg-indigo-100 text-indigo-600"
    },
    {
      icon: Shield,
      title: "BRE (Business Rule Engine)",
      description: "The AI brain. It automatically calculates risk mathematically based on age, salary, and CIBIL to either Auto-Approve, Auto-Reject, or suggest numbers.",
      example: "Instead of you manually checking math, the BRE says: 'Applicant is 24, Salary ₹30k. Rule passed! Automatic Approval limit: ₹15,000'.",
      colorClass: "bg-rose-100 text-rose-600"
    },
    {
      icon: Package,
      title: "Loan Products",
      description: "Where you create the 'packages' you sell to customers. Define interest rates, min/max tenure, and processing fees.",
      example: "You launch a 'Diwali Special Loan': ₹50,000 max, 60 days tenure, 1% interest. Borrowers will select this specific product in their app.",
      colorClass: "bg-amber-100 text-amber-600"
    },
    {
      icon: UserCog,
      title: "Roles & Users",
      description: "Controls exactly what internal staff can see and do. Ensures telecallers can't accidentally approve loans, and managers can't delete logs.",
      example: "You hire a new Telecaller. You give them the 'Telecaller' role. When they log in, they only see phone numbers and Overdue lists—not role management or profit reports.",
      colorClass: "bg-cyan-100 text-cyan-600"
    },
    {
      icon: History,
      title: "Audit Logs & DLQ",
      description: "DLQ (Dead Letter Queue) catches failed background tasks so they can be retried. Audit Logs permanently record every button clicked by an admin.",
      example: "If a Manager secretly lowers an interest rate, the Audit Log captures their Name, Time, and exact change. If an SMS fails to send, the DLQ safely stores it for a retry.",
      colorClass: "bg-slate-100 text-slate-800"
    }
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-blue-900 rounded-lg p-8 md:p-12 text-white shadow-xl overflow-hidden relative">
        <div className="absolute top-0 right-0 opacity-10 pointer-events-none transform translate-x-1/4 -translate-y-1/4">
          <BookCheck className="w-96 h-96" />
        </div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-sm font-semibold tracking-wider uppercase mb-6 shadow-sm border border-white/20">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
            Platform Encyclopedia
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight leading-tight">
            How The System Works
          </h1>
          <p className="text-lg md:text-xl text-blue-100/90 leading-relaxed font-medium">
            A simple, real-life guide designed for all staff members. Understand every module, what it does, and how it protects the company.
          </p>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {guides.map((guide, idx) => (
          <GuideCard key={idx} {...guide} />
        ))}
      </div>

      {/* Security Section */}
      <div className="mt-12 bg-white rounded-lg border border-rose-100 shadow-lg overflow-hidden relative">
        <div className="absolute top-0 left-0 w-2 h-full bg-rose-500"></div>
        <div className="p-8 md:p-10 flex flex-col md:flex-row gap-8 items-center">
            <div className="flex-shrink-0 w-24 h-24 bg-rose-100 rounded-full flex items-center justify-center border-4 border-white shadow-md">
                <Lock className="w-10 h-10 text-rose-600" />
            </div>
            <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Backend Security: Is Our Data Safe?</h2>
                <div className="space-y-3 text-slate-600 leading-relaxed">
                    <p><strong>Military-Grade Encryption:</strong> Every API response sent between the backend and frontend is heavily encrypted. Even if hackers intercept the WiFi network, they will only see randomized gibberish codes instead of Aadhaar numbers.</p>
                    <p><strong>Idempotency Shields:</strong> Double-clicking "Transfer Money" by accident will not send the customer double money. The backend uses unique keys to completely block duplicate requests instantly.</p>
                    <p><strong>XSS & NoSQL Injections:</strong> The system strictly cleanses any text a user types in to ensure malicious code cannot be saved into the databases. Rate-Limiters permanently block bots trying to brute-force passwords.</p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
