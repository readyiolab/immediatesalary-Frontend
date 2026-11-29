import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScanFace, RefreshCw, Mail, MapPin, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buildSelfieCheckDisplay } from '@/lib/utils/selfieVerificationDisplay';
import VerificationTile from './VerificationTile';

export default function SelfieTile({
    selfieVerificationStatus,
    selfieData,
    selfieCheckFeedback,
    lastAction,
    error,
    message,
    isReadOnly,
    updating,
    runningAction,
    canRunSelfieChecks,
    aadhaarPhotoSrc,
    selfiePhotoSrc,
    handleAction,
    handleFaceMatch,
    handleLivenessCheck,
    handleSendSelfieRetakeLink,
    handleUploadSelfie,
}) {
    const fileInputRef = useRef(null);
    const [uploadingSelfie, setUploadingSelfie] = useState(false);
    const [imgLoadError, setImgLoadError] = useState(false);

    const onFileSelected = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !handleUploadSelfie) return;
        setUploadingSelfie(true);
        try {
            await handleUploadSelfie(file);
            setImgLoadError(false);
        } finally {
            setUploadingSelfie(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <VerificationTile 
            stepNumber={4}
            title="Selfie — face match" 
            subtitle="Digitap vs Aadhaar" 
            icon={ScanFace} 
            status={selfieVerificationStatus} 
            description="After step 1: Digitap face match vs Aadhaar photo, liveness check, or email a new selfie link." 
            error={(['face', 'live', 'selfie_upload'].includes(lastAction) ? error : null) || ((selfieVerificationStatus === 'failed') ? selfieData?.wf_customer_message : null)} 
            message={['face', 'live', 'retake', 'selfie_upload'].includes(lastAction) ? message : null}
            responseData={buildSelfieCheckDisplay(selfieData, selfieCheckFeedback)}
            actions={!isReadOnly ? (
                <div className="flex flex-wrap items-center gap-1.5">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={onFileSelected}
                    />
                    <Button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={updating || uploadingSelfie}
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 text-[9px] font-bold uppercase tracking-wide shrink-0 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                        title="Upload customer selfie directly (e.g. from WhatsApp/email/device)"
                    >
                        {uploadingSelfie && <RefreshCw className="w-3 h-3 mr-1 animate-spin" />}
                        <Upload className="w-3 h-3 mr-1" />
                        Upload selfie
                    </Button>
                    <Button
                        onClick={() => handleAction(handleFaceMatch, 'face')}
                        disabled={updating || !canRunSelfieChecks || selfieData?.face_match_status === 'matched'}
                        variant="secondary"
                        size="sm"
                        className={cn(
                            "h-8 px-3 text-[9px] font-bold uppercase tracking-wide shrink-0",
                            selfieData?.face_match_status === 'matched'
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                : "bg-slate-900 text-white hover:bg-slate-800"
                        )}
                    >
                        {runningAction === 'face' && <RefreshCw className="w-3 h-3 mr-1 animate-spin" />}
                        {selfieData?.face_match_status === 'matched' ? 'Photo matched ✓' : 'Match photo'}
                    </Button>
                    <Button
                        onClick={() => handleAction(handleLivenessCheck, 'live')}
                        disabled={updating || !canRunSelfieChecks || Number(selfieData?.liveness_check) === 1}
                        variant="outline"
                        size="sm"
                        className={cn(
                            "h-8 px-3 text-[9px] font-bold uppercase tracking-wide shrink-0",
                            Number(selfieData?.liveness_check) === 1
                                ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                : "border-slate-200 text-slate-600"
                        )}
                    >
                        {runningAction === 'live' && <RefreshCw className="w-3 h-3 mr-1 animate-spin" />}
                        {Number(selfieData?.liveness_check) === 1 ? 'Live OK ✓' : 'Check live photo'}
                    </Button>
                    <Button
                        onClick={() => handleAction(handleSendSelfieRetakeLink, 'retake')}
                        disabled={updating || !canRunSelfieChecks || selfieVerificationStatus === 'verified'}
                        variant="outline"
                        size="sm"
                        className={cn(
                            "h-8 px-3 text-[9px] font-bold uppercase tracking-wide shrink-0",
                            selfieVerificationStatus === 'verified'
                                ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                : "border-amber-300 text-amber-900 hover:bg-amber-50"
                        )}
                        title={
                            selfieVerificationStatus === 'verified'
                                ? 'Selfie is already verified — no retake needed'
                                : 'Sends email with a phone link — customer takes a new selfie (no login)'
                        }
                    >
                        {runningAction === 'retake' && <RefreshCw className="w-3 h-3 mr-1 animate-spin" />}
                        <Mail className="w-3 h-3 mr-1" />
                        Email new selfie link
                    </Button>
                </div>
            ) : null}
        >
            <div className="space-y-4">
                {!canRunSelfieChecks && (
                    <div className="rounded-lg bg-amber-50 border border-amber-100 p-3 text-[11px] text-amber-950">
                        Complete <strong>Aadhaar verification</strong> first, then you can use the buttons above.
                    </div>
                )}
                {(aadhaarPhotoSrc || selfiePhotoSrc) ? (
                    <>
                        <div className="p-4 bg-white rounded-lg border border-slate-200/80 shadow-2xs">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
                                {aadhaarPhotoSrc && (
                                    <div className="flex flex-col items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200/60">
                                        <div className="w-full max-w-[220px] aspect-square bg-white rounded-lg overflow-hidden border border-slate-200 shadow-2xs relative group">
                                            <img 
                                                src={aadhaarPhotoSrc} 
                                                className="w-full h-full object-cover" 
                                                alt="Aadhaar" 
                                                loading="lazy" 
                                                decoding="async" 
                                            />
                                            <a
                                                href={aadhaarPhotoSrc}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[11px] font-bold uppercase tracking-wider"
                                            >
                                                View Full Photo ↗
                                            </a>
                                        </div>
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold text-slate-600 bg-white border border-slate-200 uppercase tracking-wide">
                                            Aadhaar Photo
                                        </span>
                                    </div>
                                )}
                                {selfiePhotoSrc && (
                                    <div className="flex flex-col items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200/60">
                                        {imgLoadError ? (
                                            <div className="w-full max-w-[220px] aspect-square bg-amber-50/60 rounded-lg overflow-hidden border border-amber-200 flex flex-col items-center justify-center p-3 text-center">
                                                <ScanFace className="w-8 h-8 text-amber-500 mb-1" />
                                                <p className="text-[11px] font-semibold text-amber-900">Image load retry needed</p>
                                                <p className="text-[10px] text-amber-700 mb-2">Could not display directly</p>
                                                <div className="flex flex-col gap-1.5 w-full">
                                                    <a
                                                        href={selfiePhotoSrc}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-[10px] font-bold text-indigo-700 hover:underline"
                                                    >
                                                        Open image link ↗
                                                    </a>
                                                    {!isReadOnly && (
                                                        <button
                                                            type="button"
                                                            onClick={() => fileInputRef.current?.click()}
                                                            className="text-[10px] font-semibold text-slate-700 hover:underline cursor-pointer"
                                                        >
                                                            Re-upload selfie
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="w-full max-w-[220px] aspect-square bg-white rounded-lg overflow-hidden border border-slate-200 shadow-2xs relative group">
                                                <img 
                                                    src={selfiePhotoSrc} 
                                                    className="w-full h-full object-cover" 
                                                    alt="Selfie" 
                                                    loading="lazy" 
                                                    decoding="async"
                                                    onError={() => setImgLoadError(true)} 
                                                />
                                                <a
                                                    href={selfiePhotoSrc}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="absolute inset-0 bg-slate-900/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[11px] font-bold uppercase tracking-wider"
                                                >
                                                    View Full Photo ↗
                                                </a>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 uppercase tracking-wide">
                                                Customer Selfie
                                            </span>
                                            {!isReadOnly && (
                                                <button
                                                    type="button"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="text-[10px] text-indigo-600 hover:text-indigo-800 font-semibold underline cursor-pointer"
                                                >
                                                    Change
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        {selfieData?.latitude && selfieData?.longitude ? (
                            <div className="flex items-center justify-between p-3.5 bg-indigo-50/60 rounded-lg border border-indigo-100">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-8 h-8 rounded-lg bg-indigo-100/80 flex items-center justify-center shrink-0">
                                        <MapPin className="w-4 h-4 text-indigo-600" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-bold text-slate-900 uppercase tracking-wide">Selfie Capture Location</p>
                                        <p className="text-[11px] text-slate-600 font-mono">
                                            {parseFloat(selfieData.latitude).toFixed(4)}, {parseFloat(selfieData.longitude).toFixed(4)}
                                        </p>
                                    </div>
                                </div>
                                <a
                                    href={`https://www.google.com/maps?q=${selfieData.latitude},${selfieData.longitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-indigo-200 text-[10px] font-bold uppercase tracking-wider text-indigo-700 hover:bg-indigo-50 shadow-2xs transition-all"
                                >
                                    View Map ↗
                                </a>
                            </div>
                        ) : null}
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center p-6 rounded-lg bg-slate-50 border border-dashed border-slate-300 text-center">
                        <ScanFace className="w-8 h-8 text-slate-400 mb-2" />
                        <p className="text-xs font-semibold text-slate-700">No selfie uploaded yet</p>
                        <p className="text-[11px] text-slate-500 mb-3">Customer has not taken a selfie or requires an upload.</p>
                        {!isReadOnly && (
                            <Button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={updating || uploadingSelfie}
                                size="sm"
                                variant="outline"
                                className="text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                            >
                                <Upload className="w-3.5 h-3.5 mr-1.5" />
                                Upload Selfie
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </VerificationTile>
    );
}
