import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import { globalSearch } from '../controllers/search.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', globalSearch);

export default router;


