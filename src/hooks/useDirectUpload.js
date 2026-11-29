import { useState, useCallback, useRef } from 'react';
import { uploadToS3, UPLOAD_FOLDERS, UPLOAD_CATEGORIES, UploadAbortedError } from '@/lib/services/cloudinaryUpload';

/**
 * React hook for direct S3 uploads with progress tracking and cancellation.
 */
export function useDirectUpload() {
    const [progress, setProgress] = useState(0);
    const [phase, setPhase] = useState('idle');
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);
    const abortRef = useRef(null);

    const reset = useCallback(() => {
        abortRef.current?.abort();
        abortRef.current = null;
        setProgress(0);
        setPhase('idle');
        setUploading(false);
        setError(null);
    }, []);

    const cancel = useCallback(() => {
        abortRef.current?.abort();
        abortRef.current = null;
        setUploading(false);
        setPhase('idle');
    }, []);

    const upload = useCallback(async (file, options = {}) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        try {
            setUploading(true);
            setError(null);
            setProgress(0);
            setPhase('uploading');

            const result = await uploadToS3(file, {
                ...options,
                signal: controller.signal,
                onPhase: (nextPhase) => {
                    if (!controller.signal.aborted) setPhase(nextPhase);
                },
                onProgress: (percent) => {
                    if (!controller.signal.aborted) {
                        setProgress(percent);
                    }
                },
            });

            if (!controller.signal.aborted) {
                setProgress(100);
                setPhase('uploaded');
            }

            return result;
        } catch (err) {
            if (err instanceof UploadAbortedError || err?.name === 'UploadAbortedError') {
                return null;
            }
            const errorMessage = err.message || 'Upload failed';
            if (!controller.signal.aborted) {
                setError(errorMessage);
                setPhase('error');
            }
            throw err;
        } finally {
            if (abortRef.current === controller) {
                abortRef.current = null;
            }
            if (!controller.signal.aborted) {
                setUploading(false);
            }
        }
    }, []);

    const uploadMultiple = useCallback(async (files, options = {}) => {
        const list = Array.from(files || []);
        if (list.length === 0) return [];

        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const fileProgress = new Array(list.length).fill(0);

        const reportOverall = () => {
            const overall = Math.round(fileProgress.reduce((sum, value) => sum + value, 0) / list.length);
            setProgress(overall);
        };

        try {
            setUploading(true);
            setError(null);
            setProgress(0);
            setPhase('uploading');

            const results = await Promise.all(
                list.map((file, index) =>
                    uploadToS3(file, {
                        ...options,
                        signal: controller.signal,
                        onProgress: (percent) => {
                            if (controller.signal.aborted) return;
                            fileProgress[index] = percent;
                            reportOverall();
                        },
                    })
                )
            );

            if (!controller.signal.aborted) {
                setProgress(100);
                setPhase('uploaded');
            }
            return results;
        } catch (err) {
            if (err instanceof UploadAbortedError || err?.name === 'UploadAbortedError') {
                return [];
            }
            setError(err.message || 'Upload failed');
            setPhase('error');
            throw err;
        } finally {
            if (abortRef.current === controller) {
                abortRef.current = null;
            }
            if (!controller.signal.aborted) {
                setUploading(false);
            }
        }
    }, []);

    return {
        upload,
        uploadMultiple,
        progress,
        phase,
        uploading,
        error,
        reset,
        cancel,
    };
}

export { UPLOAD_FOLDERS, UPLOAD_CATEGORIES, UploadAbortedError };

export default useDirectUpload;
