import { compressMulterUploads } from '../services/imageCompressionService.js';

/** Compress multer uploads in place; never blocks the request on failure. */
export async function compressUploadedImages(req, res, next) {
  try {
    await compressMulterUploads(req);
  } catch (error) {
    console.warn('Upload compression middleware:', error.message);
  }
  next();
}
