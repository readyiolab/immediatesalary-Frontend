import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

export default function AssignModal({
  isOpen,
  setIsOpen,
  adminsList,
  loadingAdmins,
  selectedAdminId,
  setSelectedAdminId,
  assigning,
  handleAssignSubmit,
}) {
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) setError('');
  }, [isOpen]);

  const onAssign = () => {
    if (!selectedAdminId) {
      setError('Select a telecaller.');
      return;
    }
    setError('');
    handleAssignSubmit();
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-sm gap-0 p-0 overflow-hidden rounded-lg border-slate-200 shadow-xl">
        <DialogHeader className="px-5 pt-5 pb-3 space-y-1 text-left">
          <DialogTitle className="text-base font-semibold text-slate-900">
            Assign Application
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Assign this application to a telecaller for follow-up.
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 pb-4 space-y-1">
          <Label className="text-xs font-medium text-slate-600">Telecaller</Label>
          <select
            value={selectedAdminId || ''}
            onChange={(e) => {
              setSelectedAdminId(e.target.value);
              if (error) setError('');
            }}
            disabled={loadingAdmins}
            className={`w-full h-10 rounded-lg border px-3 text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-300 ${
              error ? 'border-red-300 bg-red-50/40' : 'border-slate-200 bg-white'
            }`}
          >
            <option value="" disabled>
              {loadingAdmins ? 'Loading…' : 'Select telecaller'}
            </option>
            {adminsList.map((admin) => (
              <option key={admin.id} value={admin.id.toString()}>
                {admin.full_name}
                {admin.email ? ` · ${admin.email}` : ''}
              </option>
            ))}
          </select>
          {error && <p className="text-[11px] text-red-600 pt-0.5">{error}</p>}
        </div>

        <DialogFooter className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 gap-2 sm:justify-end">
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            className="h-9 px-4 rounded-lg text-sm"
          >
            Cancel
          </Button>
          <Button
            onClick={onAssign}
            disabled={assigning || loadingAdmins}
            loading={assigning}
            className="h-9 min-w-[5.5rem] px-4 rounded-lg text-sm bg-purple-600 hover:bg-purple-700 text-white"
          >
            Assign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
