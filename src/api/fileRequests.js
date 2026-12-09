import { DEPTS } from '../config/constants';
import { request } from './client';

// The UI keeps the department as an index into DEPTS and writes "Most urgent";
// the API uses the department name and "Most Urgent". These mappers sit on that boundary.
const PRIORITY_OUT = { 'Most urgent': 'Most Urgent' };
const PRIORITY_IN = { 'Most Urgent': 'Most urgent' };

export function fromDto(d) {
  return {
    id: d.id,
    sub: d.subject || '',
    dept: DEPTS.includes(d.issuingDepartment) ? DEPTS.indexOf(d.issuingDepartment) : '',
    ref: d.referenceNumber || '',
    type: d.advertisementType || '',
    rec: d.receivedOn || '',
    pri: PRIORITY_IN[d.priority] || d.priority || '',
    status: d.status,
    html: d.summaryContent || '',
    d1: d.publicationFrom || '',
    d2: d.publicationTo || '',
    med: d.mediaCategory || [],
    to: d.assigneeName || '',
    docName: d.documentName || '', // set when a document is stored on the server
    docType: d.documentContentType || '',
    file: null, // local File for this session; the stored copy is fetched on preview
  };
}

export function toDto(i) {
  return {
    subject: i.sub,
    issuingDepartment: DEPTS[i.dept] ?? null,
    advertisementType: i.type || null,
    receivedOn: i.rec || null,
    priority: PRIORITY_OUT[i.pri] || i.pri || null,
    status: i.status,
    publicationFrom: i.d1 || null,
    publicationTo: i.d2 || null,
    mediaCategory: i.med,
    summaryContent: i.html || null,
    assigneeId: null,
    assigneeName: i.to || null,
  };
}

export const listDrafts = () => request('/file-requests/drafts').then(r => r.map(fromDto));
export const listSubmitted = () => request('/file-requests/submitted').then(r => r.map(fromDto));
export const createRequest = item => request('/file-requests', { method: 'POST', body: toDto(item) }).then(fromDto);
export const updateRequest = (id, item) => request(`/file-requests/${id}`, { method: 'PUT', body: toDto(item) }).then(fromDto);
