import { httpClient, safeErrorMessage } from '@/core/api/httpClient';
import { extractPhotoUrls, isPhotoHighlightCandidate } from './highlightsUtils';

export { extractPhotoUrls, isPhotoHighlightCandidate };

export async function fetchBranchHighlightPhotos(branchId) {
  try {
    const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    const res = await httpClient.get(`/branches/highlights${query}`);
    const data = res?.data ?? res;
    return Array.isArray(data?.highlightPhotos) ? data.highlightPhotos : [];
  } catch {
    return [];
  }
}

export async function updateBranchHighlightPhotos({ urls = [], action = 'add', branchId } = {}) {
  const cleanUrls = extractPhotoUrls(urls);
  if (cleanUrls.length === 0) {
    throw new Error('Please upload at least one image photo first.');
  }
  try {
    const res = await httpClient.post('/branches/highlights', {
      urls: cleanUrls,
      action,
      ...(branchId ? { branchId } : {}),
    });
    const data = res?.data ?? res;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('branch_highlights_changed', { detail: data }));
    }
    return {
      branchId: data?.branchId || branchId || null,
      highlightPhotos: Array.isArray(data?.highlightPhotos) ? data.highlightPhotos : [],
      added: Array.isArray(data?.added) ? data.added : [],
      removed: Array.isArray(data?.removed) ? data.removed : [],
    };
  } catch (err) {
    throw new Error(safeErrorMessage(err, 'Could not update highlight photos. Please try again.'));
  }
}
