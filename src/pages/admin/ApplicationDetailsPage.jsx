import React, { useMemo } from 'react';
import { useParams, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { ApplicationProvider } from '@/components/admin/application-details/context/ApplicationContext';
import ApplicationDetailContent from '@/components/admin/application-details/ApplicationDetailContent';
import { SECTION_META, normalizeSectionId } from '@/components/admin/application-details/shell/sectionConfig';

export default function ApplicationDetailsPage() {
    const { applicationId } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { onApplicationUpdated } = useOutletContext() || {};

    const defaultTab = useMemo(() => {
        const raw = normalizeSectionId(searchParams.get('tab') || '');
        return raw && SECTION_META[raw] ? raw : 'overview';
    }, [searchParams]);

    const handleClose = () => {
        // Unlock is handled once in ApplicationContext on unmount
        navigate('/admin/applications');
    };

    return (
        <div className="animate-in fade-in slide-in-from-right-4 duration-500">
            <ApplicationProvider 
                key={applicationId}
                applicationId={applicationId}
                isOpen={true}
                onClose={handleClose}
                onUpdate={(appId, newStatus) => onApplicationUpdated?.(appId, newStatus)}
                defaultTab={defaultTab}
                persistTabInUrl
            >
                <ApplicationDetailContent />
            </ApplicationProvider>
        </div>
    );
}
