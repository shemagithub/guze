import fs from 'fs';
import path from 'path';

let sharpPromise = null;

async function getSharp() {
  if (!sharpPromise) {
    sharpPromise = import('sharp').then((m) => m.default).catch(() => null);
  }
  return sharpPromise;
}

const COMPRESSIBLE = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const SKIP_IF_UNDER_BYTES = 180_000;

function mimeForExt(ext) {
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

/**
 * Compress and resize an uploaded image.
 * Returns { path, filename } for the final file (may differ if PNG→JPEG).
 */
export async function compressImageAtPath(
  filePath,
  { maxWidth = 1600, maxHeight = 1600, quality = 80 } = {}
) {
  if (!filePath || !fs.existsSync(filePath)) {
    return null;
  }

  const ext = path.extname(filePath).toLowerCase();
  if (!COMPRESSIBLE.has(ext)) {
    return { path: filePath, filename: path.basename(filePath) };
  }

  const sharp = await getSharp();
  if (!sharp) {
    return { path: filePath, filename: path.basename(filePath) };
  }

  try {
    const input = sharp(filePath, { failOn: 'none' });
    const meta = await input.metadata();
    if (!meta.width) {
      return { path: filePath, filename: path.basename(filePath) };
    }

    const hasAlpha = Boolean(meta.hasAlpha);
    const stats = fs.statSync(filePath);
    const alreadySmall =
      stats.size <= SKIP_IF_UNDER_BYTES &&
      meta.width <= maxWidth &&
      meta.height <= maxHeight;

    // Opaque PNG → JPEG for much smaller files; otherwise skip tiny already-optimized photos.
    const shouldConvertPng = ext === '.png' && !hasAlpha;
    if (alreadySmall && !shouldConvertPng) {
      return { path: filePath, filename: path.basename(filePath) };
    }

    let pipeline = input.rotate().resize({
      width: maxWidth,
      height: maxHeight,
      fit: 'inside',
      withoutEnlargement: true,
    });

    const tmpPath = `${filePath}.opt.tmp`;
    let finalPath = filePath;
    let finalExt = ext;

    if (ext === '.png' && hasAlpha) {
      // Faster than level 9; still good enough for admin uploads.
      await pipeline.png({ compressionLevel: 6, quality: 90 }).toFile(tmpPath);
    } else if (ext === '.webp') {
      await pipeline.webp({ quality }).toFile(tmpPath);
    } else {
      // Convert opaque PNG (and other non-JPEG) to JPEG.
      await pipeline.jpeg({ quality, mozjpeg: false }).toFile(tmpPath);
      if (ext !== '.jpg' && ext !== '.jpeg') {
        finalPath = filePath.replace(/\.(png|webp)$/i, '.jpg');
        finalExt = '.jpg';
      }
    }

    if (finalPath !== filePath) {
      fs.renameSync(tmpPath, finalPath);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } else {
      fs.renameSync(tmpPath, filePath);
    }

    return {
      path: finalPath,
      filename: path.basename(finalPath),
      mimetype: mimeForExt(finalExt),
    };
  } catch (error) {
    try {
      if (fs.existsSync(`${filePath}.opt.tmp`)) fs.unlinkSync(`${filePath}.opt.tmp`);
    } catch {
      // ignore
    }
    console.warn('Image compression skipped:', filePath, error.message);
    return { path: filePath, filename: path.basename(filePath) };
  }
}

export function collectMulterFiles(req) {
  const files = [];
  if (req?.file?.path) files.push(req.file);
  if (req?.files) {
    for (const group of Object.values(req.files)) {
      if (Array.isArray(group)) {
        group.forEach((f) => f?.path && files.push(f));
      } else if (group?.path) {
        files.push(group);
      }
    }
  }
  return files;
}

/**
 * Compress multer uploads and sync path/filename/mimetype when the extension changes.
 */
export async function compressMulterUploads(req, options = {}) {
  const files = collectMulterFiles(req);
  if (!files.length) return;

  await Promise.all(
    files.map(async (file) => {
      const result = await compressImageAtPath(file.path, options);
      if (!result) return;

      file.path = result.path;
      file.filename = result.filename;
      if (result.mimetype) {
        file.mimetype = result.mimetype;
      }
    })
  );
}
