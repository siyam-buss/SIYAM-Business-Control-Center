import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CloudUpload,
  Download,
  ExternalLink,
  File as FileIcon,
  FileJson,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  History,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  AlertCircle,
  ChevronRight,
  Check,
  DatabaseBackup,
} from 'lucide-react';
import {
  initGoogleAuth,
  googleSignIn,
  googleSignOut,
  clearGoogleAccessToken,
} from '@/lib/google-auth';
import {
  DriveApiError,
  FOLDER_MIME_TYPE,
  createDriveFolder,
  deleteDriveFilePermanently,
  describeActivityAction,
  downloadDriveFile,
  formatBytes,
  getDriveAbout,
  getDriveFileActivity,
  getMimeLabel,
  listDriveFiles,
  renameDriveFile,
  setDriveFileStarred,
  setDriveFileTrashed,
  uploadDriveFile,
  type DriveAboutResponse,
  type DriveActivityEntry,
  type DriveFile,
  type DriveFilterMode,
} from '@/lib/google-drive-service';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

interface BreadcrumbItem {
  id: string;
  name: string;
}

type ConfirmAction =
  | { kind: 'trash'; files: DriveFile[] }
  | { kind: 'restore'; files: DriveFile[] }
  | { kind: 'delete'; files: DriveFile[] }
  | { kind: 'rename'; file: DriveFile; newName: string };

const FILTER_TABS: Array<{ key: DriveFilterMode; label: string }> = [
  { key: 'all', label: 'All Files' },
  { key: 'folders', label: 'Folders' },
  { key: 'docs', label: 'Docs & Sheets' },
  { key: 'media', label: 'Images & PDFs' },
  { key: 'starred', label: 'Starred' },
  { key: 'trash', label: 'Trash' },
];

function FileTypeIcon({ mimeType }: { mimeType: string }) {
  if (mimeType === FOLDER_MIME_TYPE) {
    return <Folder className="w-4.5 h-4.5 text-[#10B981] fill-[#ECFDF5] shrink-0" />;
  }
  if (
    mimeType === 'application/vnd.google-apps.spreadsheet' ||
    mimeType === 'text/csv'
  ) {
    return <FileSpreadsheet className="w-4.5 h-4.5 text-emerald-600 shrink-0" />;
  }
  if (mimeType === 'application/vnd.google-apps.document') {
    return <FileText className="w-4.5 h-4.5 text-blue-600 shrink-0" />;
  }
  if (mimeType === 'application/json') {
    return <FileJson className="w-4.5 h-4.5 text-amber-600 shrink-0" />;
  }
  if (mimeType.startsWith('image/')) {
    return <ImageIcon className="w-4.5 h-4.5 text-purple-600 shrink-0" />;
  }
  if (mimeType === 'application/pdf') {
    return <FileText className="w-4.5 h-4.5 text-red-600 shrink-0" />;
  }
  return <FileIcon className="w-4.5 h-4.5 text-[#6B7280] shrink-0" />;
}

function GoogleSignInButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="gsi-material-button"
    >
      <div className="gsi-material-button-state" />
      <div className="gsi-material-button-content-wrapper">
        <div className="gsi-material-button-icon">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            style={{ display: 'block' }}
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        </div>
        <span className="gsi-material-button-contents">
          {disabled ? 'Connecting...' : 'Sign in with Google'}
        </span>
      </div>
    </button>
  );
}

export function GoogleDrive() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auth gate states (always start gated)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Drive workspace states
  const [about, setAbout] = useState<DriveAboutResponse | null>(null);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>();
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [filter, setFilter] = useState<DriveFilterMode>('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { id: 'root', name: 'My Drive' },
  ]);
  const currentFolder = breadcrumbs[breadcrumbs.length - 1];

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isUploading, setIsUploading] = useState(false);

  // Dialog states
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  const [renameTarget, setRenameTarget] = useState<DriveFile | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [isExecutingAction, setIsExecutingAction] = useState(false);

  const [activityTarget, setActivityTarget] = useState<DriveFile | null>(null);
  const [activityItems, setActivityItems] = useState<DriveActivityEntry[]>([]);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);

  const handleAuthExpired = useCallback(() => {
    clearGoogleAccessToken();
    setAccessToken(null);
    setGoogleUser(null);
    setAbout(null);
    setFiles([]);
    setSelectedIds(new Set());
    setNeedsAuth(true);
    setAuthNotice('Your Google Drive session expired. Please sign in again to continue.');
  }, []);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, token) => {
        setGoogleUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const loadAbout = useCallback(async () => {
    try {
      const info = await getDriveAbout();
      setAbout(info);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        handleAuthExpired();
      }
    }
  }, [handleAuthExpired]);

  const loadFiles = useCallback(
    async (pageToken?: string) => {
      if (!accessToken) return;
      if (pageToken) {
        setIsLoadingMore(true);
      } else {
        setIsLoadingFiles(true);
        setSelectedIds(new Set());
      }
      setFetchError(null);

      try {
        const res = await listDriveFiles({
          folderId: currentFolder.id,
          search: activeSearch,
          filter,
          pageToken,
          pageSize: 50,
        });
        setFiles((prev) => (pageToken ? [...prev, ...(res.files || [])] : res.files || []));
        setNextPageToken(res.nextPageToken);
      } catch (err) {
        if (err instanceof DriveApiError && err.status === 401) {
          handleAuthExpired();
          return;
        }
        setFetchError(
          err instanceof Error ? err.message : 'Unable to load files from Google Drive.'
        );
      } finally {
        setIsLoadingFiles(false);
        setIsLoadingMore(false);
      }
    },
    [accessToken, activeSearch, currentFolder.id, filter, handleAuthExpired]
  );

  useEffect(() => {
    if (!needsAuth && accessToken) {
      void loadAbout();
    }
  }, [needsAuth, accessToken, loadAbout]);

  useEffect(() => {
    if (!needsAuth && accessToken) {
      void loadFiles();
    }
  }, [needsAuth, accessToken, loadFiles]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setAccessToken(result.accessToken);
        setNeedsAuth(false);
        toast({
          title: 'Google Drive connected',
          description: `Signed in as ${result.user.email || result.user.displayName}.`,
        });
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.';
      setAuthNotice(message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await googleSignOut();
    setGoogleUser(null);
    setAccessToken(null);
    setAbout(null);
    setFiles([]);
    setSelectedIds(new Set());
    setBreadcrumbs([{ id: 'root', name: 'My Drive' }]);
    setFilter('all');
    setSearchInput('');
    setActiveSearch('');
    setNeedsAuth(true);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleOpenFolder = (folder: DriveFile) => {
    if (folder.mimeType !== FOLDER_MIME_TYPE || folder.trashed) return;
    setActiveSearch('');
    setSearchInput('');
    setFilter('all');
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
  };

  const handleBreadcrumbClick = (index: number) => {
    setActiveSearch('');
    setSearchInput('');
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    setIsCreatingFolder(true);
    try {
      await createDriveFolder(name, currentFolder.id);
      setIsNewFolderOpen(false);
      setNewFolderName('');
      toast({ title: 'Folder created', description: `"${name}" added to ${currentFolder.name}.` });
      await loadFiles();
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        handleAuthExpired();
        return;
      }
      toast({
        title: 'Could not create folder',
        description: err instanceof Error ? err.message : 'Request failed.',
        variant: 'destructive',
      });
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files;
    if (!picked || picked.length === 0) return;
    setIsUploading(true);
    try {
      let uploadedCount = 0;
      for (const file of Array.from(picked)) {
        await uploadDriveFile(
          file,
          file.name,
          file.type || 'application/octet-stream',
          currentFolder.id
        );
        uploadedCount += 1;
      }
      toast({
        title: 'Upload complete',
        description: `${uploadedCount} file${uploadedCount > 1 ? 's' : ''} uploaded to ${currentFolder.name}.`,
      });
      await loadFiles();
      await loadAbout();
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        handleAuthExpired();
        return;
      }
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Could not upload file.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveBackupSnapshot = async () => {
    setIsUploading(true);
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const snapshotPayload = {
        exportedAt: new Date().toISOString(),
        source: 'SIYAM Business Control Center',
        folder: currentFolder.name,
        localKeys: Object.keys(localStorage)
          .filter((key) => !key.toLowerCase().includes('token') && !key.toLowerCase().includes('password'))
          .reduce<Record<string, unknown>>((acc, key) => {
            const raw = localStorage.getItem(key);
            if (!raw) return acc;
            try {
              acc[key] = JSON.parse(raw);
            } catch {
              acc[key] = raw;
            }
            return acc;
          }, {}),
      };

      const fileName = `siyam-backup-${timestamp}.json`;
      const blob = new Blob([JSON.stringify(snapshotPayload, null, 2)], {
        type: 'application/json',
      });
      await uploadDriveFile(blob, fileName, 'application/json', currentFolder.id);
      toast({
        title: 'Backup saved to Google Drive',
        description: `Saved "${fileName}" in ${currentFolder.name}.`,
      });
      await loadFiles();
      await loadAbout();
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        handleAuthExpired();
        return;
      }
      toast({
        title: 'Backup failed',
        description: err instanceof Error ? err.message : 'Could not upload backup snapshot.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (file: DriveFile) => {
    try {
      await downloadDriveFile(file);
      toast({ title: 'Download started', description: file.name });
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        handleAuthExpired();
        return;
      }
      toast({
        title: 'Download failed',
        description: err instanceof Error ? err.message : 'Unable to download file.',
        variant: 'destructive',
      });
    }
  };

  const handleToggleStar = async (file: DriveFile) => {
    try {
      const updated = await setDriveFileStarred(file.id, !file.starred);
      setFiles((prev) =>
        prev.map((item) =>
          item.id === file.id ? { ...item, starred: updated.starred } : item
        )
      );
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        handleAuthExpired();
        return;
      }
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not update star status.',
        variant: 'destructive',
      });
    }
  };

  const handleOpenActivity = async (file: DriveFile) => {
    setActivityTarget(file);
    setActivityItems([]);
    setIsLoadingActivity(true);
    try {
      const entries = await getDriveFileActivity(file.id);
      setActivityItems(entries);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        handleAuthExpired();
      }
    } finally {
      setIsLoadingActivity(false);
    }
  };

  const handleRequestRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === renameTarget.name) {
      setRenameTarget(null);
      return;
    }
    const target = renameTarget;
    setRenameTarget(null);
    setConfirmAction({ kind: 'rename', file: target, newName: trimmed });
  };

  const handleExecuteConfirmedAction = async () => {
    if (!confirmAction) return;
    setIsExecutingAction(true);
    try {
      if (confirmAction.kind === 'rename') {
        await renameDriveFile(confirmAction.file.id, confirmAction.newName);
        toast({
          title: 'Item renamed',
          description: `"${confirmAction.file.name}" is now "${confirmAction.newName}".`,
        });
      } else if (confirmAction.kind === 'trash') {
        for (const f of confirmAction.files) {
          await setDriveFileTrashed(f.id, true);
        }
        toast({
          title: 'Moved to Trash',
          description: `${confirmAction.files.length} item(s) moved to Trash.`,
        });
      } else if (confirmAction.kind === 'restore') {
        for (const f of confirmAction.files) {
          await setDriveFileTrashed(f.id, false);
        }
        toast({
          title: 'Restored from Trash',
          description: `${confirmAction.files.length} item(s) restored.`,
        });
      } else if (confirmAction.kind === 'delete') {
        for (const f of confirmAction.files) {
          await deleteDriveFilePermanently(f.id);
        }
        toast({
          title: 'Permanently deleted',
          description: `${confirmAction.files.length} item(s) deleted from Google Drive.`,
        });
      }
      setConfirmAction(null);
      setSelectedIds(new Set());
      await loadFiles();
      await loadAbout();
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        setConfirmAction(null);
        handleAuthExpired();
        return;
      }
      toast({
        title: 'Operation failed',
        description: err instanceof Error ? err.message : 'Unable to complete action.',
        variant: 'destructive',
      });
    } finally {
      setIsExecutingAction(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === files.length && files.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(files.map((f) => f.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedFiles = files.filter((f) => selectedIds.has(f.id));

  // Loading auth state
  if (isCheckingAuth) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[#6B7280]">
          <Loader2 className="w-6 h-6 animate-spin text-[#10B981]" />
          <p className="text-xs font-medium">Checking Google Drive connection...</p>
        </div>
      </div>
    );
  }

  // Signed-out connect landing screen
  if (needsAuth) {
    return (
      <div className="min-h-[68vh] flex items-center justify-center py-8 px-4">
        <div className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-2xl p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#10B981] shrink-0">
              <HardDrive className="w-5.5 h-5.5 stroke-[2]" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#111827] tracking-tight">
                Connect Google Drive
              </h1>
              <p className="text-xs text-[#6B7280]">
                SIYAM Business Control Center · Document & Backup Storage
              </p>
            </div>
          </div>

          <p className="text-sm text-[#374151] leading-relaxed">
            Sign in with your Google account to access your live Google Drive
            files, organize business documents into folders, upload receipts or
            reports, and save encrypted JSON backups directly to the cloud.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#4B5563]">
            <div className="flex items-start gap-2 p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
              <Folder className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#111827]">Browse & Organize</p>
                <p className="text-[#6B7280] mt-0.5">
                  Search folders, star key records, and track file activity.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
              <DatabaseBackup className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#111827]">Uploads & Backups</p>
                <p className="text-[#6B7280] mt-0.5">
                  Upload local files or save instant business backup snapshots.
                </p>
              </div>
            </div>
          </div>

          {authNotice && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{authNotice}</span>
            </div>
          )}

          <div className="pt-1 flex flex-col items-center gap-3">
            <GoogleSignInButton onClick={handleLogin} disabled={isLoggingIn} />
            <p className="text-[11px] text-[#9CA3AF] text-center">
              Your access token is held in memory only for this session. Any
              rename, trash, or delete action always asks for your confirmation.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const quotaUsed = Number(about?.storageQuota?.usage || 0);
  const quotaLimit = Number(about?.storageQuota?.limit || 0);
  const quotaPercent = quotaLimit > 0 ? Math.min(100, (quotaUsed / quotaLimit) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Top Workspace Header */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#10B981] flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#111827] tracking-tight truncate">
              Google Drive
            </h1>
            <p className="text-xs text-[#6B7280] truncate">
              Connected as{' '}
              <span className="font-medium text-[#111827]">
                {about?.user?.emailAddress || googleUser?.email || 'Google Account'}
              </span>
              {quotaLimit > 0 && (
                <span>
                  {' '}
                  · {formatBytes(quotaUsed)} of {formatBytes(quotaLimit)} used ({quotaPercent.toFixed(0)}%)
                </span>
              )}
            </p>
            {quotaLimit > 0 && (
              <div className="mt-1.5 w-48 sm:w-64 h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    quotaPercent > 90 ? 'bg-red-500' : 'bg-[#10B981]'
                  }`}
                  style={{ width: `${quotaPercent}%` }}
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isUploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CloudUpload className="w-3.5 h-3.5" />
            )}
            Upload File
          </button>

          <button
            type="button"
            onClick={() => setIsNewFolderOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F9FAFB] border border-[#E5E7EB] text-[#111827] text-xs font-medium transition-colors cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#10B981]" />
            New Folder
          </button>

          <button
            type="button"
            onClick={handleSaveBackupSnapshot}
            disabled={isUploading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F9FAFB] border border-[#E5E7EB] text-[#111827] text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer"
          >
            <DatabaseBackup className="w-3.5 h-3.5 text-[#059669]" />
            Save Backup
          </button>

          <button
            type="button"
            onClick={() => {
              void loadFiles();
              void loadAbout();
            }}
            className="inline-flex items-center justify-center p-2 rounded-lg bg-white hover:bg-[#F9FAFB] border border-[#E5E7EB] text-[#4B5563] transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-red-50 border border-[#E5E7EB] hover:border-red-200 text-[#4B5563] hover:text-red-600 text-xs font-medium transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Disconnect
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-3 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setFilter(tab.key);
                  setActiveSearch('');
                  setSearchInput('');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  filter === tab.key && !activeSearch
                    ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                    : 'text-[#4B5563] hover:bg-[#F3F4F6] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Drive files..."
              className="w-full pl-8 pr-16 py-1.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:bg-white"
            />
            {activeSearch ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveSearch('');
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#059669] hover:underline cursor-pointer"
              >
                Clear
              </button>
            ) : (
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                Search
              </button>
            )}
          </form>
        </div>

        {/* Folder breadcrumbs */}
        {(filter === 'all' || filter === 'folders') && !activeSearch && (
          <div className="flex items-center flex-wrap gap-1 pt-2 border-t border-[#F3F4F6] text-xs">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={crumb.id}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />}
                  <button
                    type="button"
                    onClick={() => handleBreadcrumbClick(idx)}
                    className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                      isLast
                        ? 'font-semibold text-[#111827]'
                        : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    {crumb.name}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Bulk selection bar */}
        {selectedFiles.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs">
            <span className="font-semibold text-[#065F46]">
              {selectedFiles.length} item{selectedFiles.length > 1 ? 's' : ''} selected
            </span>
            <div className="flex items-center gap-2">
              {filter === 'trash' ? (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({ kind: 'restore', files: selectedFiles })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#A7F3D0] text-[#059669] font-medium hover:bg-[#F0FDF4] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restore
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({ kind: 'trash', files: selectedFiles })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-amber-200 text-amber-700 font-medium hover:bg-amber-50 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Move to Trash
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setConfirmAction({ kind: 'delete', files: selectedFiles })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white font-medium hover:bg-red-700 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Delete Forever
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Inline error banner */}
      {fetchError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadFiles()}
            className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 font-medium hover:bg-red-100 shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Files Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                <th className="py-3 pl-4 pr-2 w-10">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    aria-label="Select all"
                    className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                      files.length > 0 && selectedIds.size === files.length
                        ? 'bg-[#10B981] border-[#10B981] text-white'
                        : 'bg-white border-[#D1D5DB]'
                    }`}
                  >
                    {files.length > 0 && selectedIds.size === files.length && (
                      <Check className="w-3 h-3 stroke-[3]" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-3">Name</th>
                <th className="py-3 px-3 hidden sm:table-cell">Type</th>
                <th className="py-3 px-3 hidden md:table-cell">Size</th>
                <th className="py-3 px-3 hidden lg:table-cell">Last Modified</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] text-xs">
              {isLoadingFiles ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-3.5 pl-4 pr-2">
                      <div className="w-4 h-4 rounded bg-[#F3F4F6]" />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="h-4 w-48 rounded bg-[#F3F4F6]" />
                    </td>
                    <td className="py-3.5 px-3 hidden sm:table-cell">
                      <div className="h-4 w-20 rounded bg-[#F3F4F6]" />
                    </td>
                    <td className="py-3.5 px-3 hidden md:table-cell">
                      <div className="h-4 w-14 rounded bg-[#F3F4F6]" />
                    </td>
                    <td className="py-3.5 px-3 hidden lg:table-cell">
                      <div className="h-4 w-28 rounded bg-[#F3F4F6]" />
                    </td>
                    <td className="py-3.5 pl-3 pr-4 text-right">
                      <div className="h-4 w-24 rounded bg-[#F3F4F6] ml-auto" />
                    </td>
                  </tr>
                ))
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 px-4 text-center">
                    <div className="flex flex-col items-center gap-2 text-[#6B7280]">
                      <div className="w-10 h-10 rounded-full bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center">
                        <Folder className="w-5 h-5 text-[#9CA3AF]" />
                      </div>
                      <p className="text-sm font-semibold text-[#111827]">
                        {activeSearch
                          ? `No files matching "${activeSearch}"`
                          : filter === 'trash'
                          ? 'Trash is empty'
                          : 'No files in this view'}
                      </p>
                      <p className="text-xs text-[#6B7280] max-w-sm">
                        {activeSearch
                          ? 'Try a different keyword or clear the search filter.'
                          : filter === 'trash'
                          ? 'Deleted items will appear here before permanent removal.'
                          : 'Upload a file, create a folder, or save a backup snapshot to get started.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                files.map((file) => {
                  const isFolder = file.mimeType === FOLDER_MIME_TYPE;
                  const isSelected = selectedIds.has(file.id);
                  return (
                    <tr
                      key={file.id}
                      className={`hover:bg-[#F9FAFB] transition-colors ${
                        isSelected ? 'bg-[#ECFDF5]/50' : ''
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(file.id)}
                          aria-label={`Select ${file.name}`}
                          className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                            isSelected
                              ? 'bg-[#10B981] border-[#10B981] text-white'
                              : 'bg-white border-[#D1D5DB]'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileTypeIcon mimeType={file.mimeType} />
                          {isFolder && !file.trashed ? (
                            <button
                              type="button"
                              onClick={() => handleOpenFolder(file)}
                              className="font-semibold text-[#111827] hover:text-[#059669] truncate text-left cursor-pointer"
                            >
                              {file.name}
                            </button>
                          ) : (
                            <span className="font-medium text-[#111827] truncate">
                              {file.name}
                            </span>
                          )}
                          {file.starred && (
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[#6B7280] hidden sm:table-cell whitespace-nowrap">
                        {getMimeLabel(file.mimeType)}
                      </td>
                      <td className="py-3 px-3 text-[#6B7280] tabular-nums hidden md:table-cell whitespace-nowrap">
                        {isFolder ? '—' : formatBytes(file.size)}
                      </td>
                      <td className="py-3 px-3 text-[#6B7280] hidden lg:table-cell whitespace-nowrap">
                        {file.modifiedTime
                          ? new Date(file.modifiedTime).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-4">
                        <div className="flex items-center justify-end gap-1">
                          {!file.trashed && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleToggleStar(file)}
                                title={file.starred ? 'Remove star' : 'Star item'}
                                className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#6B7280] hover:text-amber-500 cursor-pointer"
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    file.starred ? 'text-amber-400 fill-amber-400' : ''
                                  }`}
                                />
                              </button>
                              {!isFolder && (
                                <button
                                  type="button"
                                  onClick={() => void handleDownload(file)}
                                  title="Download"
                                  className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111827] cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {file.webViewLink && (
                                <a
                                  href={file.webViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Open in Google Drive"
                                  className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111827]"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleOpenActivity(file)}
                                title="Activity"
                                className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111827] cursor-pointer"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRenameTarget(file);
                                  setRenameValue(file.name);
                                }}
                                title="Rename"
                                className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111827] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({ kind: 'trash', files: [file] })
                                }
                                title="Move to Trash"
                                className="p-1.5 rounded hover:bg-red-50 text-[#6B7280] hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {file.trashed && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({ kind: 'restore', files: [file] })
                                }
                                title="Restore"
                                className="p-1.5 rounded hover:bg-[#ECFDF5] text-[#059669] cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({ kind: 'delete', files: [file] })
                                }
                                title="Delete permanently"
                                className="p-1.5 rounded hover:bg-red-50 text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {nextPageToken && !isLoadingFiles && (
          <div className="p-3 border-t border-[#F3F4F6] text-center">
            <button
              type="button"
              onClick={() => void loadFiles(nextPageToken)}
              disabled={isLoadingMore}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#F3F4F6] border border-[#E5E7EB] text-xs font-medium text-[#111827] cursor-pointer disabled:opacity-60"
            >
              {isLoadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Load more files
            </button>
          </div>
        )}
      </div>

      {/* New Folder Dialog */}
      <Dialog open={isNewFolderOpen} onOpenChange={setIsNewFolderOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
            <DialogDescription>
              Add a new folder inside <strong>{currentFolder.name}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateFolder} className="space-y-4">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="e.g. Monthly Tax Reports"
              autoFocus
              className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-sm focus:outline-none focus:border-[#10B981]"
            />
            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsNewFolderOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newFolderName.trim() || isCreatingFolder}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {isCreatingFolder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Create Folder
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog (Step 1: input new name, Step 2: confirm) */}
      <Dialog open={!!renameTarget} onOpenChange={(open) => !open && setRenameTarget(null)}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Rename Item</DialogTitle>
            <DialogDescription>
              Enter a new name for <strong>{renameTarget?.name}</strong>. You will be asked to confirm before saving.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRequestRename} className="space-y-4">
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-sm focus:outline-none focus:border-[#10B981]"
            />
            <DialogFooter>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-3.5 py-2 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!renameValue.trim()}
                className="px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                Continue
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Explicit Confirmation Modal for Mutating / Destructive Actions */}
      <Dialog
        open={!!confirmAction}
        onOpenChange={(open) => !open && !isExecutingAction && setConfirmAction(null)}
      >
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert
                className={`w-5 h-5 ${
                  confirmAction?.kind === 'delete'
                    ? 'text-red-600'
                    : confirmAction?.kind === 'trash'
                    ? 'text-amber-600'
                    : 'text-[#10B981]'
                }`}
              />
              {confirmAction?.kind === 'delete' &&
                `Delete ${confirmAction.files.length} item(s) permanently?`}
              {confirmAction?.kind === 'trash' &&
                `Move ${confirmAction.files.length} item(s) to Trash?`}
              {confirmAction?.kind === 'restore' &&
                `Restore ${confirmAction.files.length} item(s) from Trash?`}
              {confirmAction?.kind === 'rename' && 'Confirm Rename'}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.kind === 'delete' &&
                'This action permanently removes the selected item(s) from your Google Drive and cannot be undone.'}
              {confirmAction?.kind === 'trash' &&
                'The selected item(s) will be moved to Google Drive Trash. You can restore them later.'}
              {confirmAction?.kind === 'restore' &&
                'The selected item(s) will be restored back to your Google Drive.'}
              {confirmAction?.kind === 'rename' &&
                `Rename "${confirmAction.file.name}" to "${confirmAction.newName}" in Google Drive?`}
            </DialogDescription>
          </DialogHeader>

          {confirmAction && confirmAction.kind !== 'rename' && (
            <ul className="max-h-40 overflow-y-auto rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] divide-y divide-[#E5E7EB] text-xs">
              {confirmAction.files.map((item) => (
                <li key={item.id} className="px-3 py-2 flex items-center gap-2 text-[#111827]">
                  <FileTypeIcon mimeType={item.mimeType} />
                  <span className="truncate font-medium">{item.name}</span>
                </li>
              ))}
            </ul>
          )}

          <DialogFooter>
            <button
              type="button"
              disabled={isExecutingAction}
              onClick={() => setConfirmAction(null)}
              className="px-3.5 py-2 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isExecutingAction}
              onClick={() => void handleExecuteConfirmedAction()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-60 cursor-pointer ${
                confirmAction?.kind === 'delete'
                  ? 'bg-red-600 hover:bg-red-700'
                  : confirmAction?.kind === 'trash'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-[#10B981] hover:bg-[#059669]'
              }`}
            >
              {isExecutingAction && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {confirmAction?.kind === 'delete' && 'Delete Permanently'}
              {confirmAction?.kind === 'trash' && 'Move to Trash'}
              {confirmAction?.kind === 'restore' && 'Restore'}
              {confirmAction?.kind === 'rename' && 'Confirm Rename'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* File Activity Dialog */}
      <Dialog
        open={!!activityTarget}
        onOpenChange={(open) => !open && setActivityTarget(null)}
      >
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#10B981]" />
              Recent Activity
            </DialogTitle>
            <DialogDescription className="truncate">
              {activityTarget?.name}
            </DialogDescription>
          </DialogHeader>

          {isLoadingActivity ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#6B7280]">
              <Loader2 className="w-4 h-4 animate-spin text-[#10B981]" />
              Loading activity history...
            </div>
          ) : activityItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#6B7280]">
              No recent activity entries returned for this item.
            </div>
          ) : (
            <ul className="max-h-64 overflow-y-auto divide-y divide-[#F3F4F6] text-xs">
              {activityItems.map((entry, idx) => {
                const timeStr = entry.timestamp || entry.timeRange?.endTime;
                return (
                  <li key={idx} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="font-medium text-[#111827]">
                      {describeActivityAction(entry.primaryActionDetail)}
                    </span>
                    <span className="text-[#6B7280] shrink-0">
                      {timeStr
                        ? new Date(timeStr).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <DialogFooter>
            <button
              type="button"
              onClick={() => setActivityTarget(null)}
              className="px-3.5 py-2 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
            >
              Close
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
