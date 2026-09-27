import { compressUploadedImages } from '../middleware/compressUploadedImages.js';
import express from 'express';
import { authenticateToken } from '../controllers/users.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  getCompanyProfile,
  updateCompanySettings,
  getContactInfo,
  updateContactInfo,
  getSocialMediaLinks,
  updateSocialMediaLinks,
  getTeamMembers,
  getTeamMember,
  addTeamMember,
  updateTeamMember,
  deleteTeamMember,
  updateCompanyValues,
  getCompanyValues,
  uploadCompanyLogo,
  uploadCompanyLogoFile,
  getPrivacyPolicy,
  updatePrivacyPolicy,
  getHelpCenterFAQ,
  updateHelpCenterFAQ,
  getTermsOfService,
  updateTermsOfService,
  getServiceAgreement,
  updateServiceAgreement,
  getPublicBasicSettings,
  getPublicSocialMediaLinks,
  getPublicTeamMembers,
  getPublicCompanyValues,
  getPublicContactInfo,
  getPublicTermsSections,
  getPublicHelpCenter
} from '../controllers/companySettings.js';

const router = express.Router();

// Ensure upload directories exist
const ensureDir = (dirPath) => {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  } catch {}
};

// Multer storage for logo images
const logoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dest = path.join(process.cwd(), 'logoImage');
    ensureDir(dest);
    cb(null, dest);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    cb(null, `logo-${unique}${ext}`);
  }
});
const uploadLogo = multer({ storage: logoStorage, limits: { fileSize: 5 * 1024 * 1024 } });

// Multer storage for team member images (memberImage folder)
const memberStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dest = path.join(process.cwd(), 'memberImage');
    ensureDir(dest);
    cb(null, dest);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    cb(null, `member-${unique}${ext}`);
  }
});
const uploadMember = multer({ storage: memberStorage, limits: { fileSize: 5 * 1024 * 1024 } });

// Public routes (no auth)
router.get('/public/basic', getPublicBasicSettings);
router.get('/public/social', getPublicSocialMediaLinks);
router.get('/public/team', getPublicTeamMembers);
router.get('/public/values', getPublicCompanyValues);
router.get('/public/contact', getPublicContactInfo);
router.get('/public/terms', getPublicTermsSections);
router.get('/public/help-center', getPublicHelpCenter);

// Apply authentication middleware to all subsequent routes
router.use(authenticateToken);

// Get complete company profile
router.get('/profile', getCompanyProfile);

// Update company settings
router.put('/settings', updateCompanySettings);

// Privacy policy
router.get('/privacy', getPrivacyPolicy);
router.put('/privacy', updatePrivacyPolicy);

// Help Center FAQ
router.get('/help-center/faq', getHelpCenterFAQ);
router.put('/help-center/faq', updateHelpCenterFAQ);

// Terms of Service
router.get('/terms-of-service', getTermsOfService);
router.put('/terms-of-service', updateTermsOfService);

// Service Agreement
router.get('/service-agreement', getServiceAgreement);
router.put('/service-agreement', updateServiceAgreement);

// Update contact information
router.get('/contact', getContactInfo);
router.put('/contact', updateContactInfo);

// Update social media links
router.get('/social-media', getSocialMediaLinks);
router.put('/social-media', updateSocialMediaLinks);

// Team members routes
router.get('/team', getTeamMembers);
router.get('/team/:id', getTeamMember);
router.post('/team', addTeamMember);
router.put('/team/:id', updateTeamMember);
router.delete('/team/:id', deleteTeamMember);

// Update company values
router.get('/values', getCompanyValues);
router.put('/values', updateCompanyValues);

// Upload company logo
router.post('/logo', uploadCompanyLogo);
// Upload company logo file
router.post('/logo/upload', uploadLogo.single('logo'), compressUploadedImages, uploadCompanyLogoFile);
// Upload member image (optional :id to immediately assign)
router.post('/team/:id/image', uploadMember.single('image'), compressUploadedImages, async (req, res) => {
  try {
    const { id } = req.params;
    const url = `/memberImage/${req.file.filename}`;
    if (id && id !== 'new') {
      // Lazy import to avoid circular deps
      const { CompanySettingsService } = await import('../services/companySettingsService.js');
      await CompanySettingsService.setTeamMemberImage(id, url);
    }
    return res.json({ success: true, url });
  } catch (error) {
    console.error('Error handling team image upload:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload team image', error: error.message });
  }
});

export default router;
