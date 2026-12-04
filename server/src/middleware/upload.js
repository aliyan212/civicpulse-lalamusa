import multer from 'multer';

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME.has(file.mimetype)) {
    return cb(new Error('Only JPEG, PNG, WebP, and GIF image files are allowed.'));
  }
  return cb(null, true);
}

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2.5 * 1024 * 1024 },
  fileFilter,
});

export const uploadIncidentPhoto = memoryUpload;
export const uploadProofPhoto = memoryUpload;

/**
 * Convert an uploaded Multer memory file into a self-contained Base64 data URL
 * so uploaded photos persist cleanly in PostgreSQL/SQLite across ephemeral cloud restarts.
 */
export function fileToDataUrl(file) {
  if (!file || !file.buffer) return null;
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}
