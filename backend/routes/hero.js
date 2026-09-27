import { compressUploadedImages } from '../middleware/compressUploadedImages.js';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticateToken } from '../controllers/users.js';
import { listHeroes, getHeroById, createHero, updateHero, deleteHero } from '../controllers/hero.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'heroImage'));
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random()*1e9)}`;
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${unique}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg','image/png','image/webp','image/jpg'];
  if (allowed.includes(file.mimetype)) cb(null, true); else cb(new Error('Invalid file type'), false);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

const router = express.Router();

router.get('/', listHeroes);
router.get('/:id', getHeroById);
// Accept explicit image1..image5 as fields, but keep array name for backward compat
const imagesFields = [1,2,3,4,5].map(n => ({ name: `image${n}`, maxCount: 1 })).concat([{ name: 'heroImages', maxCount: 10 }]);
router.post('/', authenticateToken, upload.fields(imagesFields), compressUploadedImages, createHero);
router.put('/:id', authenticateToken, upload.fields(imagesFields), compressUploadedImages, updateHero);
router.delete('/:id', authenticateToken, deleteHero);

export default router;


