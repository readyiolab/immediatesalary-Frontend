import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Eye, CheckCircle2, XCircle } from 'lucide-react';
import BREExplanationPanel from '@/components/admin/BREExplanationPanel';

export default function ManualReviewsTable({ 
    pendingReviews, 
    reviewNotes, 
    setReviewNotes, 
    handleManualDecision, 
    openApplicationSheet 
}) {
  return (
    <Card className="border-none shadow-none">
        <CardHeader className="px-0 py-8 space-y-2">
             <CardTitle className="text-2xl font-medium tracking-tight text-slate-900 leading-none uppercase">Pending Manual Reviews</CardTitle>
             <CardDescription className="text-sm text-slate-500 font-medium">Applications flagged for manual underwriting by the risk engine.</CardDescription>
        </CardHeader>
         <CardContent className="p-0">
            <div className="overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-white border-b border-slate-200">
                            <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest pl-6">Applicant</TableHead>
                            <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest">Loan Details</TableHead>
                            <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest">Risk Profile</TableHead>
                            <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest w-[300px]">Review Reason</TableHead>
                            <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest">Decision Notes</TableHead>
                            <TableHead className="text-right text-[11px] text-slate-500 uppercase tracking-widest pr-6">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-gray-50">
                        {pendingReviews.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center text-xs text-muted-foreground">
                                    No pending reviews found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            pendingReviews.map((review) => (
                                <TableRow key={review.id} className="hover:bg-slate-50 transition-colors border-b border-gray-50 last:border-none">
                                    <TableCell className="py-7 pl-8">
                                        <div className="flex flex-col gap-1.5">
                                            <span className="text-base font-medium text-slate-900">{review.user_name}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] bg-slate-100 text-slate-500 font-medium px-2 py-0.5 rounded tracking-tighter uppercase">ID: {review.application_number}</span>
                                                <span className="text-[10px] text-slate-400 font-medium">{new Date(review.evaluated_at).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}</span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-7">
                                        <div className="flex flex-col">
                                            <span className="text-lg text-slate-950 font-medium tracking-tight">₹{review.principal_amount?.toLocaleString()}</span>
                                            <span className="text-[11px] text-slate-400 font-medium tracking-tight mt-1">{review.tenure_days} Days Tenure</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-7">
                                        <div className="flex flex-col gap-2">
                                            <div className="text-[11px] text-slate-500 uppercase font-medium tracking-tight flex items-center gap-1.5">
                                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                Score: <span className="text-slate-950">{review.approval_score}%</span>
                                            </div>
                                            <div className="text-[11px] text-slate-500 uppercase font-medium tracking-tight flex items-center gap-1.5">
                                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                                Risk: <span className="text-slate-950">{review.risk_score}</span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-7">
                                        <div className="space-y-3 max-w-[320px]">
                                            <div className="text-xs text-amber-900 bg-amber-50/80 px-4 py-3 rounded-lg border border-amber-100/60 leading-relaxed font-medium italic shadow-sm">
                                                "{review.manual_review_reason}"
                                            </div>
                                            <BREExplanationPanel
                                                explanation={review.explanation}
                                                title="Risk Summary"
                                                compact
                                            />
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-7 px-4">
                                        <Input 
                                            placeholder="Decision reason..." 
                                            className="h-11 text-xs w-[180px] rounded-lg border-slate-200 bg-white focus:bg-white focus:ring-blue-500 transition-all font-medium py-4 px-4" 
                                            value={reviewNotes[review.id] || ''} 
                                            onChange={(e) => setReviewNotes(prev => ({...prev, [review.id]: e.target.value}))}
                                        />
                                    </TableCell>
                                    <TableCell className="text-right py-7 pr-8">
                                        <div className="flex justify-end gap-2.5">
                                            <Button 
                                                size="sm" 
                                                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg h-11 px-6 gap-2 shadow-lg shadow-emerald-100 transition-all hover:-translate-y-0.5 active:scale-95 font-medium"
                                                onClick={() => handleManualDecision(review.id, 'approved')}
                                            >
                                                <CheckCircle2 className="w-4.5 h-4.5" />
                                                Approve
                                            </Button>
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 rounded-lg h-11 px-6 gap-2 transition-all hover:-translate-y-0.5 active:scale-95 font-medium shadow-sm" 
                                                onClick={() => handleManualDecision(review.id, 'rejected')}
                                            >
                                                <XCircle className="w-4.5 h-4.5" />
                                                Reject
                                            </Button>
                                            <Button
                                                size="icon"
                                                variant="outline"
                                                className="h-11 w-11 text-slate-400 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-200 rounded-lg transition-all shadow-sm group/btn"
                                                onClick={() => openApplicationSheet(review.loan_application_id)}
                                                title="View Full Application"
                                            >
                                                <Eye className="w-5 h-5 transition-transform group-hover/btn:scale-110" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )
                        ))}
                    </TableBody>
                </Table>
            </div>
         </CardContent>
    </Card>
  );
}
