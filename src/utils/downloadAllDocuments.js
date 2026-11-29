import { documentsAPI } from '@/lib/api';
import {
  downloadBlob,
  errorMessageFromBlobResponse,
  filenameFromContentDisposition,
} from '@/utils/downloadBlob';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const activeDownloads = new Map();

/**
 * Queue a ZIP of every application document, poll until the worker finishes,
 * then save the file. Leaving the page does not cancel the job.
 */
export async function downloadAllApplicationDocuments(applicationId, applicationNumber = null, options = {}) {
  if (!applicationId) {
    throw new Error('Application ID is required');
  }

  const key = String(applicationId);
  if (activeDownloads.has(key)) {
    return activeDownloads.get(key);
  }

  const downloadPromise = (async () => {
    const onStatus = typeof options.onStatus === 'function' ? options.onStatus : null;
    const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;

    const started = await documentsAPI.downloadAllDocuments(applicationId);
    if (started?.status !== 1 || !started.data?.jobId) {
      throw new Error(started?.message || 'Failed to queue documents');
    }

    let job = started.data;
    const deadline = Date.now() + 10 * 60 * 1000;
    while (job.status !== 'completed' && job.status !== 'failed') {
      onStatus?.(job.status === 'processing' ? 'processing' : 'queued');
      if (Date.now() > deadline) {
        throw new Error('The ZIP is still being prepared. You can keep working and try again.');
      }
      await sleep(2000);
      const statusRes = await documentsAPI.getDocumentZipJob(applicationId, job.jobId);
      if (statusRes?.status !== 1 || !statusRes.data) {
        throw new Error(statusRes?.message || 'Could not check the ZIP');
      }
      job = statusRes.data;
    }

    if (job.status === 'failed') {
      throw new Error(job.error || 'Failed to prepare documents');
    }

    onStatus?.('ready');
    onStatus?.('downloading');
    onProgress?.({ percent: 0 });

    const fallbackName = job.fileName || `${applicationNumber || applicationId}_documents.zip`;
    const response = await documentsAPI.downloadDocumentZipFile(
      applicationId,
      job.jobId,
      (event) => {
        if (!event?.total) return;
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress?.({ percent });
      }
    );

    const blob = response?.data instanceof Blob
      ? response.data
      : new Blob([response?.data || response], { type: 'application/zip' });

    if (blob.type && blob.type.includes('json')) {
      const text = await blob.text();
      try {
        const json = JSON.parse(text);
        throw new Error(json.message || json.error || 'Failed to download documents');
      } catch (err) {
        if (err instanceof SyntaxError) {
          throw new Error('Failed to download documents');
        }
        throw err;
      }
    }

    const headerName = filenameFromContentDisposition(
      response?.headers?.['content-disposition'],
      fallbackName
    );
    onProgress?.({ percent: 100 });
    downloadBlob(blob, headerName, 'application/zip');

    return { fileName: headerName };
  })();

  activeDownloads.set(key, downloadPromise);
  try {
    return await downloadPromise;
  } finally {
    activeDownloads.delete(key);
  }
}

export { errorMessageFromBlobResponse };
