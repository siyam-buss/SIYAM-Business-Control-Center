import { getGoogleAccessToken, clearGoogleAccessToken } from './google-auth';

export const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
export const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
export const DRIVE_ACTIVITY_BASE = 'https://driveactivity.googleapis.com/v2';

export const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';

export interface DriveUser {
  displayName?: string;
  emailAddress?: string;
  photoLink?: string;
}

export interface DriveStorageQuota {
  limit?: string;
  usage?: string;
  usageInDrive?: string;
  usageInDriveTrash?: string;
}

export interface DriveAboutResponse {
  user: DriveUser;
  storageQuota: DriveStorageQuota;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  createdTime?: string;
  starred?: boolean;
  trashed?: boolean;
  parents?: string[];
  webViewLink?: string;
  iconLink?: string;
  thumbnailLink?: string;
  owners?: Array<{ displayName?: string; emailAddress?: string }>;
}

export interface DriveListResponse {
  files: DriveFile[];
  nextPageToken?: string;
}

export interface DriveActivityEntry {
  timestamp?: string;
  timeRange?: { startTime?: string; endTime?: string };
  primaryActionDetail?: Record<string, unknown>;
  actors?: Array<{
    user?: {
      knownUser?: { personName?: string; isCurrentUser?: boolean };
    };
  }>;
  targets?: Array<{
    driveItem?: { name?: string; title?: string; mimeType?: string };
  }>;
}

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

async function requireToken(): Promise<string> {
  const token = await getGoogleAccessToken();
  if (!token) {
    throw new DriveApiError('Not signed in to Google Drive.', 401);
  }
  return token;
}

async function driveFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = await requireToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, { ...init, headers });

  if (response.status === 401) {
    clearGoogleAccessToken();
    throw new DriveApiError(
      'Your Google Drive session has expired. Please sign in again.',
      401
    );
  }

  if (!response.ok) {
    let message = `Google Drive request failed (${response.status}).`;
    try {
      const errBody = await response.json();
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // keep default message
    }
    throw new DriveApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function escapeQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export type DriveFilterMode =
  | 'all'
  | 'folders'
  | 'docs'
  | 'media'
  | 'starred'
  | 'trash';

export interface ListFilesOptions {
  folderId?: string | null;
  search?: string;
  filter?: DriveFilterMode;
  pageToken?: string;
  pageSize?: number;
}

export async function getDriveAbout(): Promise<DriveAboutResponse> {
  const params = new URLSearchParams({
    fields: 'user(displayName,emailAddress,photoLink),storageQuota(limit,usage,usageInDrive,usageInDriveTrash)',
  });
  return driveFetch<DriveAboutResponse>(`${DRIVE_API_BASE}/about?${params.toString()}`);
}

export async function listDriveFiles(
  options: ListFilesOptions = {}
): Promise<DriveListResponse> {
  const {
    folderId = 'root',
    search = '',
    filter = 'all',
    pageToken,
    pageSize = 50,
  } = options;

  const conditions: string[] = [];

  if (filter === 'trash') {
    conditions.push('trashed = true');
  } else {
    conditions.push('trashed = false');
  }

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    conditions.push(`name contains '${escapeQueryValue(trimmedSearch)}'`);
  } else if (filter === 'starred') {
    conditions.push('starred = true');
  } else if (filter === 'trash') {
    // show all trashed files regardless of parent
  } else if (filter === 'folders') {
    conditions.push(`mimeType = '${FOLDER_MIME_TYPE}'`);
    if (folderId) {
      conditions.push(`'${escapeQueryValue(folderId)}' in parents`);
    }
  } else if (filter === 'docs') {
    conditions.push(
      `(mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'text/csv' or mimeType = 'application/json')`
    );
  } else if (filter === 'media') {
    conditions.push(
      `(mimeType contains 'image/' or mimeType = 'application/pdf')`
    );
  } else if (folderId) {
    conditions.push(`'${escapeQueryValue(folderId)}' in parents`);
  }

  const params = new URLSearchParams({
    q: conditions.join(' and '),
    pageSize: String(pageSize),
    orderBy: 'folder,modifiedTime desc',
    fields:
      'nextPageToken,files(id,name,mimeType,size,modifiedTime,createdTime,starred,trashed,parents,webViewLink,iconLink,thumbnailLink,owners(displayName,emailAddress))',
  });

  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  return driveFetch<DriveListResponse>(`${DRIVE_API_BASE}/files?${params.toString()}`);
}

export async function createDriveFolder(
  name: string,
  parentId?: string | null
): Promise<DriveFile> {
  const metadata: Record<string, unknown> = {
    name: name.trim(),
    mimeType: FOLDER_MIME_TYPE,
  };
  if (parentId) {
    metadata.parents = [parentId];
  }

  return driveFetch<DriveFile>(`${DRIVE_API_BASE}/files?fields=id,name,mimeType,modifiedTime,webViewLink,parents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata),
  });
}

export async function uploadDriveFile(
  file: Blob,
  fileName: string,
  mimeType: string,
  parentId?: string | null
): Promise<DriveFile> {
  const token = await requireToken();
  const metadata: Record<string, unknown> = {
    name: fileName,
  };
  if (parentId) {
    metadata.parents = [parentId];
  }

  const formData = new FormData();
  formData.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  formData.append('file', file, fileName);

  const response = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink,parents`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  );

  if (response.status === 401) {
    clearGoogleAccessToken();
    throw new DriveApiError(
      'Your Google Drive session has expired. Please sign in again.',
      401
    );
  }

  if (!response.ok) {
    let message = `Failed to upload file (${response.status}).`;
    try {
      const errBody = await response.json();
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // keep default message
    }
    throw new DriveApiError(message, response.status);
  }

  // Note: content-type header intentionally omitted so browser sets multipart boundary
  void mimeType;
  return (await response.json()) as DriveFile;
}

export async function renameDriveFile(
  fileId: string,
  newName: string
): Promise<DriveFile> {
  return driveFetch<DriveFile>(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,modifiedTime`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim() }),
    }
  );
}

export async function setDriveFileTrashed(
  fileId: string,
  trashed: boolean
): Promise<DriveFile> {
  return driveFetch<DriveFile>(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,trashed`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed }),
    }
  );
}

export async function setDriveFileStarred(
  fileId: string,
  starred: boolean
): Promise<DriveFile> {
  return driveFetch<DriveFile>(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,starred`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ starred }),
    }
  );
}

export async function deleteDriveFilePermanently(fileId: string): Promise<void> {
  await driveFetch<void>(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
  });
}

function getExportConfigForMime(mimeType: string): {
  exportMime: string;
  extension: string;
} | null {
  switch (mimeType) {
    case 'application/vnd.google-apps.document':
      return { exportMime: 'application/pdf', extension: '.pdf' };
    case 'application/vnd.google-apps.spreadsheet':
      return {
        exportMime:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        extension: '.xlsx',
      };
    case 'application/vnd.google-apps.presentation':
      return {
        exportMime:
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        extension: '.pptx',
      };
    case 'application/vnd.google-apps.drawing':
      return { exportMime: 'image/png', extension: '.png' };
    default:
      return null;
  }
}

export async function downloadDriveFile(file: DriveFile): Promise<void> {
  const token = await requireToken();
  const exportConfig = getExportConfigForMime(file.mimeType);

  const url = exportConfig
    ? `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}/export?mimeType=${encodeURIComponent(exportConfig.exportMime)}`
    : `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401) {
    clearGoogleAccessToken();
    throw new DriveApiError(
      'Your Google Drive session has expired. Please sign in again.',
      401
    );
  }

  if (!response.ok) {
    throw new DriveApiError(`Download failed (${response.status}).`, response.status);
  }

  const blob = await response.blob();
  const downloadName = exportConfig
    ? file.name.endsWith(exportConfig.extension)
      ? file.name
      : `${file.name}${exportConfig.extension}`
    : file.name;

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = downloadName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export async function getDriveFileActivity(
  fileId: string
): Promise<DriveActivityEntry[]> {
  try {
    const res = await driveFetch<{ activities?: DriveActivityEntry[] }>(
      `${DRIVE_ACTIVITY_BASE}/activity:query`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: `items/${fileId}`,
          pageSize: 15,
        }),
      }
    );
    return res.activities || [];
  } catch (err) {
    if (err instanceof DriveApiError && err.status === 401) {
      throw err;
    }
    return [];
  }
}

export function formatBytes(bytes?: string | number): string {
  if (bytes === undefined || bytes === null || bytes === '') return '—';
  const value = typeof bytes === 'string' ? Number(bytes) : bytes;
  if (!Number.isFinite(value) || value < 0) return '—';
  if (value === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  const num = value / Math.pow(1024, idx);
  return `${num >= 100 ? num.toFixed(0) : num.toFixed(1)} ${units[idx]}`;
}

export function getMimeLabel(mimeType: string): string {
  switch (mimeType) {
    case FOLDER_MIME_TYPE:
      return 'Folder';
    case 'application/vnd.google-apps.document':
      return 'Google Doc';
    case 'application/vnd.google-apps.spreadsheet':
      return 'Google Sheet';
    case 'application/vnd.google-apps.presentation':
      return 'Google Slides';
    case 'application/pdf':
      return 'PDF Document';
    case 'application/json':
      return 'JSON Data';
    case 'text/csv':
      return 'CSV Spreadsheet';
    default:
      if (mimeType.startsWith('image/')) return 'Image';
      if (mimeType.startsWith('video/')) return 'Video';
      if (mimeType.startsWith('audio/')) return 'Audio';
      if (mimeType.startsWith('text/')) return 'Text File';
      return 'File';
  }
}

export function describeActivityAction(detail?: Record<string, unknown>): string {
  if (!detail) return 'Updated';
  if (detail.create) return 'Created';
  if (detail.edit) return 'Edited';
  if (detail.move) return 'Moved';
  if (detail.rename) return 'Renamed';
  if (detail.delete) return 'Deleted / Trashed';
  if (detail.restore) return 'Restored';
  if (detail.permissionChange) return 'Sharing updated';
  if (detail.comment) return 'Commented';
  return 'Activity recorded';
}
