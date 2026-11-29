import { useCallback, useEffect, useRef, useState } from 'react';
import { adminAPI } from '@/lib/api';

export function useApplicationBureauSummary({ applicationId, loanApp }) {
    const [bureauSummary, setBureauSummary] = useState(null);
    const [bureauSummaryLoading, setBureauSummaryLoading] = useState(false);
    const bureauSummaryRef = useRef(null);
    const inflightRef = useRef(null);

    const [bureauDetail, setBureauDetail] = useState(null);
    const [bureauDetailLoading, setBureauDetailLoading] = useState(false);
    const [bureauDetailError, setBureauDetailError] = useState('');
    const bureauDetailRef = useRef(null);
    const inflightDetailRef = useRef(null);

    const applicationRef = loanApp?.application_number || applicationId;
    const applicationRefAlive = useRef(applicationRef);
    applicationRefAlive.current = applicationRef;

    useEffect(() => {
        bureauSummaryRef.current = null;
        setBureauSummary(null);
        inflightRef.current = null;
        bureauDetailRef.current = null;
        setBureauDetail(null);
        setBureauDetailError('');
        inflightDetailRef.current = null;
    }, [applicationRef]);

    const fetchBureauSummary = useCallback(async ({ force = false } = {}) => {
        if (!applicationRef) return null;
        if (!force && bureauSummaryRef.current) return bureauSummaryRef.current;
        if (inflightRef.current) return inflightRef.current;

        const requestedRef = applicationRef;
        setBureauSummaryLoading(true);
        const promise = adminAPI
            .getCreditBureauSummary(requestedRef)
            .then((res) => {
                // Ignore stale responses after staff switch applications
                if (applicationRefAlive.current !== requestedRef) return null;
                if (res?.status === 1 && res.data) {
                    bureauSummaryRef.current = res.data;
                    setBureauSummary(res.data);
                    return res.data;
                }
                bureauSummaryRef.current = null;
                setBureauSummary(null);
                return null;
            })
            .catch(() => {
                if (applicationRefAlive.current !== requestedRef) return null;
                bureauSummaryRef.current = null;
                setBureauSummary(null);
                return null;
            })
            .finally(() => {
                if (inflightRef.current === promise) inflightRef.current = null;
                if (applicationRefAlive.current === requestedRef) {
                    setBureauSummaryLoading(false);
                }
            });

        inflightRef.current = promise;
        return promise;
    }, [applicationRef]);

    const fetchBureauDetail = useCallback(async ({ force = false } = {}) => {
        if (!applicationRef) return null;
        if (!force && bureauDetailRef.current) return bureauDetailRef.current;
        if (inflightDetailRef.current) return inflightDetailRef.current;

        const requestedRef = applicationRef;
        setBureauDetailLoading(true);
        setBureauDetailError('');
        const promise = adminAPI
            .getCreditBureauDetail(requestedRef)
            .then((res) => {
                if (applicationRefAlive.current !== requestedRef) return null;
                if (res?.status === 1 && res.data) {
                    bureauDetailRef.current = res.data;
                    setBureauDetail(res.data);
                    return res.data;
                }
                bureauDetailRef.current = null;
                setBureauDetail(null);
                if (res?.message) setBureauDetailError(res.message);
                return null;
            })
            .catch((err) => {
                if (applicationRefAlive.current !== requestedRef) return null;
                bureauDetailRef.current = null;
                setBureauDetail(null);
                setBureauDetailError(err?.message || 'Failed to load full credit report');
                return null;
            })
            .finally(() => {
                if (inflightDetailRef.current === promise) inflightDetailRef.current = null;
                if (applicationRefAlive.current === requestedRef) {
                    setBureauDetailLoading(false);
                }
            });

        inflightDetailRef.current = promise;
        return promise;
    }, [applicationRef]);

    const fetchBureauReport = useCallback(async ({ force = false } = {}) => {
        const detail = await fetchBureauDetail({ force });
        if (detail) return detail;
        return fetchBureauSummary({ force });
    }, [fetchBureauDetail, fetchBureauSummary]);

    const invalidateBureauSummary = useCallback(() => {
        bureauSummaryRef.current = null;
        setBureauSummary(null);
        inflightRef.current = null;
        bureauDetailRef.current = null;
        setBureauDetail(null);
        setBureauDetailError('');
        inflightDetailRef.current = null;
    }, []);

    return {
        bureauSummary,
        setBureauSummary,
        bureauSummaryLoading,
        fetchBureauSummary,
        bureauDetail,
        setBureauDetail,
        bureauDetailLoading,
        bureauDetailError,
        fetchBureauDetail,
        fetchBureauReport,
        invalidateBureauSummary,
    };
}
