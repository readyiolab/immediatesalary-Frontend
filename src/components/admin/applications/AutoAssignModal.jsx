import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

export default function AutoAssignModal({
    isOpen,
    setIsOpen,
    autoAssignLoading,
    autoAssignResult,
    handleAutoAssignConfirm
}) {
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-2xl rounded-lg p-5 border-none shadow-2xl overflow-hidden bg-white/80 backdrop-blur-xl">
                 <div className="absolute top-0 right-0 p-12 -mr-16 -mt-16 bg-indigo-50/50 rounded-full blur-3xl" />
                 
                <DialogHeader className="relative z-10">
                    <div className="w-14 h-14 bg-indigo-600 rounded-lg flex items-center justify-center mb-4 shadow-xl shadow-indigo-200">
                        <Sparkles className="h-7 w-7 text-white" />
                    </div>
                    <DialogTitle className="text-2xl font-light tracking-tight text-gray-900 uppercase">
                        AI Distribution
                    </DialogTitle>
                    <DialogDescription className="text-xs uppercase tracking-widest text-gray-400 font-medium">
                        Ready to optimize team workload.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-5 relative z-10 flex flex-col items-center justify-center text-center">
                    {autoAssignLoading ? (
                        <div className="space-y-4">
                            <Spinner className="h-10 w-10 text-indigo-600 mx-auto" />
                            <p className="text-xs uppercase tracking-widest text-indigo-600 animate-pulse">Calculating optimal balance...</p>
                        </div>
                    ) : autoAssignResult ? (
                        <div className="space-y-4 w-full">
                            <div className="p-4 rounded-lg bg-green-50/50 border border-green-100 flex items-start gap-4 text-left">
                                <div className="p-2 bg-white rounded-lg shadow-sm">
                                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-medium text-green-900 uppercase tracking-tight">Optimization Complete</h4>
                                    <p className="text-xs text-green-700 mt-1 lowercase font-medium leading-relaxed">
                                        We found <span className="font-bold">{autoAssignResult.totalApplications}</span> unassigned applications and will distribute them between <span className="font-bold">{autoAssignResult.totalAdmins}</span> active team members.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 text-left">
                                <div className="p-4 rounded-lg bg-white border border-gray-100 shadow-sm">
                                    <div className="text-[10px] text-gray-400 uppercase tracking-widest font-medium">Avg Batch</div>
                                    <div className="text-xl text-gray-900 mt-1 uppercase font-medium">{Math.ceil(autoAssignResult.totalApplications / autoAssignResult.totalAdmins)} Apps</div>
                                </div>
                                <div className="p-4 rounded-lg bg-white border border-gray-100 shadow-sm">
                                    <div className="text-[10px] text-gray-400 uppercase tracking-widest font-medium">Efficiency</div>
                                    <div className="text-xl text-indigo-600 mt-1 uppercase font-medium">High</div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="p-4 rounded-lg bg-amber-50/50 border border-amber-100 flex items-start gap-4 text-left">
                            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-700 uppercase tracking-tight font-medium leading-relaxed">
                                Could not find unassigned applications for these filters.
                            </p>
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-3 relative z-10">
                    {autoAssignResult && !autoAssignLoading && (
                        <Button 
                            onClick={handleAutoAssignConfirm} 
                            className="h-14 w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl shadow-indigo-200 text-xs uppercase tracking-widest font-medium transition-all"
                        >
                            Execute Smart Assign
                        </Button>
                    )}
                    <Button 
                        variant="ghost" 
                        onClick={() => setIsOpen(false)} 
                        className="h-12 w-full text-gray-400 hover:text-gray-600 text-[10px] uppercase tracking-widest font-medium"
                    >
                        {autoAssignResult ? "Review Manual" : "Close"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
