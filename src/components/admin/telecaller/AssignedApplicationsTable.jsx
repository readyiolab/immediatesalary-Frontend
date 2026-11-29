import React from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Phone, FileText, User } from 'lucide-react';

export default function AssignedApplicationsTable({ 
    loading, 
    applications, 
    openSheet, 
    handleFill 
}) {
  return (
    <div className="overflow-hidden min-h-[300px]">
        {loading ? (
            <div className="flex flex-col items-center justify-center p-20 gap-4">
                <Spinner className="w-8 h-8 text-blue-600" />
                <p className="text-slate-400 text-[10px] uppercase tracking-widest animate-pulse font-medium">Loading assignments...</p>
            </div>
        ) : applications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="p-4 bg-slate-50 rounded-full mb-4">
                   <Phone className="w-10 h-10 text-slate-300" />
                </div>
                <h3 className="text-lg text-slate-900 mb-1 font-medium tracking-tight">No active assignments</h3>
                <p className="text-slate-500 text-xs max-w-xs font-medium">Applications assigned to you will appear here for immediate action.</p>
            </div>
        ) : (
            <Table>
                <TableHeader>
                    <TableRow className="bg-white border-b border-slate-200">
                        <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest pl-6 font-medium">Application</TableHead>
                        <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest font-medium">Customer</TableHead>
                        <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest font-medium">Status</TableHead>
                        <TableHead className="text-[11px] text-slate-500 uppercase tracking-widest font-medium">Last Call</TableHead>
                        <TableHead className="text-right text-[11px] text-slate-500 uppercase tracking-widest pr-6 font-medium">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-gray-50">
                    {applications.map((app) => (
                        <tr key={app.id} className="group hover:bg-slate-50 transition-colors border-b border-gray-50 last:border-none cursor-pointer" onClick={() => openSheet(app.id)}>
                            <td className="px-4 py-5">
                                <div className="flex flex-col">
                                    <span className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors">{app.application_number}</span>
                                    <span className="text-[10px] text-gray-400 uppercase tracking-tighter mt-1 font-mono">Salary Advance</span>
                                </div>
                            </td>
                            <td className="px-4 py-5">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 text-[11px] shadow-inner font-medium uppercase">
                                        {app.full_name?.substring(0, 2).toUpperCase() || "U"}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-sm text-gray-900 font-medium">{app.full_name}</span>
                                        <span className="text-[10px] text-gray-400 tracking-wide mt-0.5">{app.mobile}</span>
                                    </div>
                                </div>
                            </td>
                            <td className="px-4 py-5">
                                <Badge variant="outline" className="font-medium text-[10px] uppercase tracking-wide px-2 py-0.5 border-gray-100 bg-white text-gray-600">
                                    {app.application_status?.replaceAll('_', ' ')}
                                </Badge>
                            </td>
                            <td className="px-4 py-5">
                                <div className="flex flex-col">
                                    <span className="text-sm text-gray-700 font-medium">
                                        {app.last_call_at ? new Date(app.last_call_at).toLocaleDateString() : 'Never Called'}
                                    </span>
                                    {app.last_call_status && (
                                        <span className={`text-[10px] uppercase tracking-tighter mt-1 ${
                                            app.last_call_status.toLowerCase().includes('success') ? 'text-green-500' : 'text-amber-500'
                                        }`}>
                                            {app.last_call_status}
                                        </span>
                                    )}
                                </div>
                            </td>
                            <td className="px-4 py-5 text-right pr-6">
                                <div className="flex justify-end gap-2 opacity-40 group-hover:opacity-100 transition-opacity">
                                    <Button 
                                        size="sm" 
                                        variant="outline" 
                                        className="h-9 px-4 border-slate-100 text-slate-600 hover:text-blue-600 rounded-lg font-medium shadow-sm"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            openSheet(app.id);
                                        }}
                                    >
                                        View Detail
                                    </Button>
                                    {['draft', 'submitted', 'pending_eligibility', 'pending_pd'].includes(app.application_status) && (
                                        <Button 
                                            size="sm" 
                                            className="h-9 px-5 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white border border-indigo-100 rounded-lg font-medium shadow-sm transition-all"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleFill(app);
                                            }}
                                        >
                                            Fill Now
                                        </Button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </TableBody>
            </Table>
        )}
    </div>
  );
}
