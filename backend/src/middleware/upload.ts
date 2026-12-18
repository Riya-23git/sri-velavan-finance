import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { env } from '../config/env';
import { badRequest } from '../lib/errors';

export const uploadRoot = path.resolve(env.UPLOAD_DIR);
fs.mkdirSync(uploadRoot, { recursive: true });

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return cb(badRequest('Only JPG, PNG or WEBP images are allowed'));
    cb(null, true);
  },
});

/** Detects the real type from magic bytes – never trusts the file name or browser mime type. SVG is rejected (XSS). */
function sniff(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

export async function saveImage(file: Express.Multer.File | undefined, folder: 'branches' | 'content' | 'banners' | 'loans') {
  if (!file) throw badRequest('Please choose an image to upload');
  const ext = sniff(file.buffer);
  if (!ext) throw badRequest('File is not a valid JPG, PNG or WEBP image');
  const dir = path.join(uploadRoot, folder);
  await fs.promises.mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
  await fs.promises.writeFile(path.join(dir, name), file.buffer, { mode: 0o644 });
  return `${env.PUBLIC_BASE_URL}/uploads/${folder}/${name}`;
}

export async function deleteImageByUrl(url: string | null | undefined) {
  if (!url) return;
  const idx = url.indexOf('/uploads/');
  if (idx < 0) return;
  const rel = url.slice(idx + '/uploads/'.length);
  const full = path.resolve(uploadRoot, rel);
  if (!full.startsWith(uploadRoot + path.sep)) return; // path traversal guard
  await fs.promises.unlink(full).catch(() => undefined);
}
