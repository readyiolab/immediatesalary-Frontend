import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { UserPlus, Sparkles } from 'lucide-react';

export default function BatchAssignModal({
    isOpen,
    setIsOpen,
    adminsList,
    loadingAdmins,
    batchAssignConfig,
    setBatchAssignConfig,
    assigning,
    handleBatchAssignSubmit,
    handleAutoAssignOpen
}) {
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-2xl rounded-lg p-5 border-none shadow-2xl overflow-hidden">
                <div className="absolute top-0 right-0 p-12 -mr-16 -mt-16 bg-blue-50/50 rounded-full blur-3xl" />
                
                <DialogHeader className="relative z-10">
                    <div className="w-14 h-14 bg-blue-600 rounded-lg flex items-center justify-center mb-4 shadow-xl shadow-blue-200">
                        <UserPlus className="h-7 w-7 text-white" />
                    </div>
                    <DialogTitle className="text-2xl font-light tracking-tight text-gray-900 uppercase">
                        Batch Assign
                    </DialogTitle>
                    <DialogDescription className="text-xs uppercase tracking-widest text-gray-400 font-medium">
                        Distribute workload across your team efficiently.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4 relative z-10">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] uppercase tracking-widest text-gray-400 ml-1">Limit</label>
                            <input 
                                type="number" 
                                className="h-12 w-full rounded-lg border border-gray-100 bg-gray-50/50 px-4 text-sm focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                                placeholder="E.g. 50"
                                value={batchAssignConfig.limit}
                                onChange={(e) => setBatchAssignConfig({...batchAssignConfig, limit: e.target.value})}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] uppercase tracking-widest text-gray-400 ml-1">Current Status</label>
                            <select
                                value={batchAssignConfig.status || ''}
                                onChange={(e) => setBatchAssignConfig({ ...batchAssignConfig, status: e.target.value })}
                                className="h-12 w-full rounded-lg border border-gray-100 bg-gray-50/50 px-4 text-xs uppercase tracking-tight text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="" disabled>Status</option>
                                <option value="submitted">Submitted</option>
                                <option value="pending_eligibility">Pending Eligibility</option>
                                <option value="under_review">Under Review</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-gray-400 ml-1">Select Telecaller</label>
                        <select
                            value={batchAssignConfig.adminId || ''}
                            onChange={(e) => setBatchAssignConfig({ ...batchAssignConfig, adminId: e.target.value })}
                            disabled={loadingAdmins}
                            className="h-14 w-full rounded-lg border border-gray-100 bg-gray-50 px-4 text-xs uppercase tracking-widest text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="" disabled>
                                {loadingAdmins ? 'Loading team...' : 'Choose teammate'}
                            </option>
                            {adminsList.map(admin => (
                                <option key={admin.id} value={admin.id.toString()}>
                                    {admin.full_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="pt-2">
                        <button 
                            onClick={handleAutoAssignOpen}
                            className="w-full py-4 px-4 rounded-lg border border-dashed border-indigo-200 bg-indigo-50/30 text-indigo-600 flex items-center justify-between hover:bg-indigo-50 transition-all group"
                        >
                            <div className="flex items-center gap-3">
                                <Sparkles className="h-5 w-5 animate-pulse" />
                                <div className="text-left">
                                    <div className="text-xs uppercase tracking-widest font-medium">Smart Auto-Assign</div>
                                    <div className="text-[9px] opacity-60 uppercase tracking-tighter">AI-driven workload distribution</div>
                                </div>
                            </div>
                            <div className="h-6 w-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs group-hover:scale-110 transition-transform">→</div>
                        </button>
                    </div>
                </div>

                <div className="flex flex-col gap-3 relative z-10 pt-2">
                    <Button 
                        onClick={handleBatchAssignSubmit} 
                        disabled={assigning || !batchAssignConfig.adminId}
                        loading={assigning}
                        className="h-14 w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-200 text-xs uppercase tracking-widest font-medium transition-all"
                    >
                        Confirm Assignment
                    </Button>
                    <Button 
                        variant="ghost" 
                        onClick={() => setIsOpen(false)} 
                        className="h-12 w-full text-gray-400 hover:text-gray-600 text-[10px] uppercase tracking-widest font-medium"
                    >
                        Cancel for now
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
