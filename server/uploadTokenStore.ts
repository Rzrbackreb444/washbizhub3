const UPLOAD_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

interface PendingUpload {
  userId: string;
  approvedContentType: string;
  expiresAt: number;
}

const pendingUploads = new Map<string, PendingUpload>();

function cleanupExpired(): void {
  const now = Date.now();
  for (const [path, entry] of pendingUploads.entries()) {
    if (entry.expiresAt < now) pendingUploads.delete(path);
  }
}

export function registerPendingUpload(objectPath: string, userId: string, approvedContentType: string): void {
  cleanupExpired();
  pendingUploads.set(objectPath, { userId, approvedContentType, expiresAt: Date.now() + UPLOAD_TOKEN_TTL_MS });
}

export function validateAndConsumePendingUpload(objectPath: string, userId: string): { approved: true; approvedContentType: string } | { approved: false } {
  const entry = pendingUploads.get(objectPath);
  if (!entry) return { approved: false };
  if (entry.expiresAt < Date.now()) {
    pendingUploads.delete(objectPath);
    return { approved: false };
  }
  if (entry.userId !== userId) return { approved: false };
  const approvedContentType = entry.approvedContentType;
  pendingUploads.delete(objectPath);
  return { approved: true, approvedContentType };
}
