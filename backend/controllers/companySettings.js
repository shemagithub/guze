import { CompanySettingsService } from '../services/companySettingsService.js';

// Get complete company profile
export const getCompanyProfile = async (req, res) => {
  try {
    const profile = await CompanySettingsService.getCompleteCompanyProfile();
    res.json({
      success: true,
      data: profile
    });
  } catch (error) {
    console.error('Error fetching company profile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch company profile',
      error: error.message
    });
  }
};

// Public: basic branding (no auth)
export const getPublicBasicSettings = async (req, res) => {
  try {
    const profile = await CompanySettingsService.getCompleteCompanyProfile();
    const settings = profile?.settings || {};
    const branding = settings.branding || {};
    const basic = settings.basic_info || {};
    res.json({
      success: true,
      data: {
        company_name: basic.company_name?.value || 'GUZE',
        company_logo_url: branding.company_logo_url?.value || '',
        founded_year: basic.founded_year?.value || '',
        company_tagline: basic.company_tagline?.value || '',
        company_description: basic.company_description?.value || '',
        mission_statement: basic.mission_statement?.value || '',
        vision_statement: basic.vision_statement?.value || '',
        app_store_url: branding.app_store_url?.value || '',
        play_store_url: branding.play_store_url?.value || '',
      }
    });
  } catch (error) {
    console.error('Error fetching public basic settings:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch public basic settings', error: error.message });
  }
};

// Public: social media links (no auth)
export const getPublicSocialMediaLinks = async (req, res) => {
  try {
    const profile = await CompanySettingsService.getCompleteCompanyProfile();
    const social = profile?.socialMedia || {};
    const mapLink = (obj) => obj ? ({ username: obj.username || null, url: obj.url || null, phone: obj.phone || null }) : undefined;
    res.json({
      success: true,
      data: {
        whatsapp: mapLink(social.whatsapp) || null,
        instagram: mapLink(social.instagram) || null,
        facebook: mapLink(social.facebook) || null,
        twitter: mapLink(social.twitter) || null,
        linkedin: mapLink(social.linkedin) || null,
      }
    });
  } catch (error) {
    console.error('Error fetching public social media:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch social media', error: error.message });
  }
};

// Public: team members (no auth)
export const getPublicTeamMembers = async (req, res) => {
  try {
    const teamMembers = await CompanySettingsService.getAllTeamMembers();
    res.json({
      success: true,
      data: teamMembers
    });
  } catch (error) {
    console.error('Error fetching public team members:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch team members', error: error.message });
  }
};

// Public: company values (no auth)
export const getPublicCompanyValues = async (req, res) => {
  try {
    const values = await CompanySettingsService.getAllCompanyValues();
    res.json({
      success: true,
      data: values
    });
  } catch (error) {
    console.error('Error fetching public company values:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch company values', error: error.message });
  }
};

// Public: contact info (no auth)
export const getPublicContactInfo = async (req, res) => {
  try {
    const contactInfo = await CompanySettingsService.getAllContactInfo();
    res.json({
      success: true,
      data: contactInfo
    });
  } catch (error) {
    console.error('Error fetching public contact info:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch contact info', error: error.message });
  }
};

// Public: terms and conditions sections (no auth)
export const getPublicTermsSections = async (req, res) => {
  try {
    const profile = await CompanySettingsService.getCompleteCompanyProfile();
    const settings = profile?.settings || {};
    const basic = settings.basic_info || {};
    const branding = settings.branding || {};
    const policies = settings.policies || {};

    const getVal = (obj, key, fallback = '') => (obj[key]?.value ?? fallback);

    const data = {
      company: {
        name: getVal(basic, 'company_name', 'GUZE'),
        logo_url: getVal(branding, 'company_logo_url', '')
      },
      sections: {
        overview: getVal(policies, 'terms_of_service', ''),
        acceptance_of_terms: getVal(policies, 'terms_acceptance_of_terms', ''),
        use_license: getVal(policies, 'terms_use_license', ''),
        user_accounts: getVal(policies, 'terms_user_accounts', ''),
        prohibited_uses: getVal(policies, 'terms_prohibited_uses', ''),
        content_policy: getVal(policies, 'terms_content_policy', ''),
        privacy_policy: getVal(policies, 'terms_privacy_policy_section', ''),
        payment_terms: getVal(policies, 'terms_payment_terms', ''),
        refund_policy: getVal(policies, 'terms_refund_policy', ''),
        disclaimer: getVal(policies, 'terms_disclaimer', ''),
        governing_law: getVal(policies, 'terms_governing_law', ''),
        changes_to_terms: getVal(policies, 'terms_changes_to_terms', ''),
        service_agreement: getVal(policies, 'service_agreement', ''),
        // Legal sections
        legal_overview: getVal(policies, 'legal_overview', ''),
        legal_copyright: getVal(policies, 'legal_copyright', ''),
        legal_trademark: getVal(policies, 'legal_trademark', ''),
        legal_data_protection: getVal(policies, 'legal_data_protection', ''),
        legal_limitation_of_liability: getVal(policies, 'legal_limitation_of_liability', ''),
        legal_indemnification: getVal(policies, 'legal_indemnification', ''),
        legal_dispute_resolution: getVal(policies, 'legal_dispute_resolution', '')
      }
    };

    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching public terms sections:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch terms', error: error.message });
  }
};

// Get public help center content
export const getPublicHelpCenter = async (req, res) => {
  try {
    const profile = await CompanySettingsService.getCompleteCompanyProfile();
    
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Company settings not found' });
    }

    const settings = profile?.settings || {};
    const basic = settings.basic_info || {};
    const branding = settings.branding || {};
    const policies = settings.policies || {};

    const getVal = (obj, key, fallback = '') => (obj[key]?.value ?? fallback);

    const data = {
      company: {
        name: getVal(basic, 'company_name', 'GUZE'),
        logo_url: getVal(branding, 'company_logo_url', '')
      },
      sections: {
        introduction: getVal(policies, 'help_center_faq', ''),
        faq_account: getVal(policies, 'faq_account', ''),
        faq_password: getVal(policies, 'faq_password', ''),
        faq_track_order: getVal(policies, 'faq_track_order', ''),
        faq_cancel_order: getVal(policies, 'faq_cancel_order', ''),
        faq_shipping: getVal(policies, 'faq_shipping', ''),
        faq_international: getVal(policies, 'faq_international', ''),
        faq_return_policy: getVal(policies, 'faq_return_policy', ''),
        faq_return_process: getVal(policies, 'faq_return_process', '')
      }
    };

    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching public help center:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch help center', error: error.message });
  }
};

// Update company settings
export const updateCompanySettings = async (req, res) => {
  try {
    const { settings } = req.body;
    
    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Settings data is required'
      });
    }

    const settingsArray = Object.entries(settings).map(([key, value]) => ({
      key,
      value: typeof value === 'object' ? value.value : value
    }));

    const success = await CompanySettingsService.updateMultipleSettings(settingsArray);
    
    if (success) {
      res.json({
        success: true,
        message: 'Company settings updated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to update company settings'
      });
    }
  } catch (error) {
    console.error('Error updating company settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update company settings',
      error: error.message
    });
  }
};

// Get privacy policy content
export const getPrivacyPolicy = async (req, res) => {
  try {
    const setting = await CompanySettingsService.getSetting('privacy_content');
    res.json({ success: true, data: { privacy_content: setting?.setting_value || '' } });
  } catch (error) {
    console.error('Error fetching privacy policy:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch privacy policy', error: error.message });
  }
};

// Update privacy policy content
export const updatePrivacyPolicy = async (req, res) => {
  try {
    const { privacy_content } = req.body;
    if (typeof privacy_content !== 'string') {
      return res.status(400).json({ success: false, message: 'privacy_content must be a string' });
    }
    const ok = await CompanySettingsService.updateSetting('privacy_content', privacy_content, 'policies', 'text');
    if (ok) {
      return res.json({ success: true, message: 'Privacy policy updated' });
    }
    return res.status(400).json({ success: false, message: 'Failed to update privacy policy' });
  } catch (error) {
    console.error('Error updating privacy policy:', error);
    res.status(500).json({ success: false, message: 'Failed to update privacy policy', error: error.message });
  }
};

// Help Center FAQ
export const getHelpCenterFAQ = async (req, res) => {
  try {
    const setting = await CompanySettingsService.getSetting('help_center_faq');
    res.json({ success: true, data: { help_center_faq: setting?.setting_value || '' } });
  } catch (error) {
    console.error('Error fetching help center FAQ:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch help center FAQ', error: error.message });
  }
};

export const updateHelpCenterFAQ = async (req, res) => {
  try {
    const { help_center_faq } = req.body;
    if (typeof help_center_faq !== 'string') {
      return res.status(400).json({ success: false, message: 'help_center_faq must be a string' });
    }
    const ok = await CompanySettingsService.updateSetting('help_center_faq', help_center_faq, 'policies', 'text');
    if (ok) return res.json({ success: true, message: 'Help Center FAQ updated' });
    return res.status(400).json({ success: false, message: 'Failed to update Help Center FAQ' });
  } catch (error) {
    console.error('Error updating help center FAQ:', error);
    res.status(500).json({ success: false, message: 'Failed to update help center FAQ', error: error.message });
  }
};

// Terms of Service and Service Agreement
export const getTermsOfService = async (req, res) => {
  try {
    const setting = await CompanySettingsService.getSetting('terms_of_service');
    res.json({ success: true, data: { terms_of_service: setting?.setting_value || '' } });
  } catch (error) {
    console.error('Error fetching terms of service:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch terms of service', error: error.message });
  }
};

export const updateTermsOfService = async (req, res) => {
  try {
    const { terms_of_service } = req.body;
    if (typeof terms_of_service !== 'string') {
      return res.status(400).json({ success: false, message: 'terms_of_service must be a string' });
    }
    const ok = await CompanySettingsService.updateSetting('terms_of_service', terms_of_service, 'policies', 'text');
    if (ok) return res.json({ success: true, message: 'Terms of Service updated' });
    return res.status(400).json({ success: false, message: 'Failed to update Terms of Service' });
  } catch (error) {
    console.error('Error updating terms of service:', error);
    res.status(500).json({ success: false, message: 'Failed to update terms of service', error: error.message });
  }
};

export const getServiceAgreement = async (req, res) => {
  try {
    const setting = await CompanySettingsService.getSetting('service_agreement');
    res.json({ success: true, data: { service_agreement: setting?.setting_value || '' } });
  } catch (error) {
    console.error('Error fetching service agreement:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch service agreement', error: error.message });
  }
};

export const updateServiceAgreement = async (req, res) => {
  try {
    const { service_agreement } = req.body;
    if (typeof service_agreement !== 'string') {
      return res.status(400).json({ success: false, message: 'service_agreement must be a string' });
    }
    const ok = await CompanySettingsService.updateSetting('service_agreement', service_agreement, 'policies', 'text');
    if (ok) return res.json({ success: true, message: 'Service Agreement updated' });
    return res.status(400).json({ success: false, message: 'Failed to update Service Agreement' });
  } catch (error) {
    console.error('Error updating service agreement:', error);
    res.status(500).json({ success: false, message: 'Failed to update service agreement', error: error.message });
  }
};

// Update contact information
export const updateContactInfo = async (req, res) => {
  try {
    const { contactInfo } = req.body;
    
    if (!contactInfo || typeof contactInfo !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Contact information data is required'
      });
    }

    const updates = [];
    for (const [contactType, data] of Object.entries(contactInfo)) {
      const value = typeof data === 'object' ? data.value : data;
      const displayName = typeof data === 'object' ? data.display_name : null;
      updates.push(CompanySettingsService.updateContactInfo(contactType, value, displayName));
    }

    await Promise.all(updates);
    
    res.json({
      success: true,
      message: 'Contact information updated successfully'
    });
  } catch (error) {
    console.error('Error updating contact info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update contact information',
      error: error.message
    });
  }
};

// Get contact information
export const getContactInfo = async (req, res) => {
  try {
    const rows = await CompanySettingsService.getAllContactInfo();
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching contact info:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch contact information', error: error.message });
  }
};

// Update social media links
export const updateSocialMediaLinks = async (req, res) => {
  try {
    const { socialMedia } = req.body;
    
    if (!socialMedia || typeof socialMedia !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Social media data is required'
      });
    }

    const updates = [];

    // WhatsApp: accept phone number, convert to wa.me URL and set username to phone
    if (socialMedia.whatsapp) {
      const phoneRaw = socialMedia.whatsapp.phone || socialMedia.whatsapp.username || '';
      const phone = String(phoneRaw).replace(/\s|-/g, '');
      const url = phone ? `https://wa.me/${phone.replace(/[^0-9+]/g, '')}` : '';
      updates.push(CompanySettingsService.updateSocialMediaLink('whatsapp', url, phone, 'WhatsApp'));
    }

    // Other platforms: expect username and profileUrl -> map to username and url
    const mapPlatforms = ['instagram', 'facebook', 'twitter', 'linkedin'];
    for (const platform of mapPlatforms) {
      if (socialMedia[platform]) {
        const username = socialMedia[platform].username || null;
        const url = socialMedia[platform].profileUrl || socialMedia[platform].url || null;
        const displayName = (platform.charAt(0).toUpperCase() + platform.slice(1));
        updates.push(CompanySettingsService.updateSocialMediaLink(platform, url, username, displayName));
      }
    }

    await Promise.all(updates);
    
    res.json({
      success: true,
      message: 'Social media links updated successfully'
    });
  } catch (error) {
    console.error('Error updating social media links:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update social media links',
      error: error.message
    });
  }
};

// Get social media links
export const getSocialMediaLinks = async (req, res) => {
  try {
    const rows = await CompanySettingsService.getAllSocialMediaLinks();
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching social media links:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch social media links', error: error.message });
  }
};

// Get team members
export const getTeamMembers = async (req, res) => {
  try {
    const teamMembers = await CompanySettingsService.getAllTeamMembers();
    res.json({
      success: true,
      data: teamMembers
    });
  } catch (error) {
    console.error('Error fetching team members:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch team members',
      error: error.message
    });
  }
};

// Get single team member
export const getTeamMember = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ success: false, message: 'Team member ID is required' });
    const member = await CompanySettingsService.getTeamMemberById(id);
    if (!member) return res.status(404).json({ success: false, message: 'Team member not found' });
    return res.json({ success: true, data: member });
  } catch (error) {
    console.error('Error fetching team member:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch team member', error: error.message });
  }
};

// Add team member
export const addTeamMember = async (req, res) => {
  try {
    const { name, role, email, phone = null, bio = null, profile_image_url = null } = req.body;
    
    if (!name || !role || !email) {
      return res.status(400).json({
        success: false,
        message: 'Name, role, and email are required'
      });
    }

    const teamMemberId = await CompanySettingsService.addTeamMember({
      name,
      role,
      email,
      phone,
      bio,
      profileImageUrl: profile_image_url
    });

    res.status(201).json({
      success: true,
      message: 'Team member added successfully',
      data: { id: teamMemberId }
    });
  } catch (error) {
    console.error('Error adding team member:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add team member',
      error: error.message
    });
  }
};

// Update team member
export const updateTeamMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, email, phone = null, bio = null, profile_image_url = null } = req.body;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Team member ID is required'
      });
    }

    const success = await CompanySettingsService.updateTeamMember(id, {
      name,
      role,
      email,
      phone,
      bio,
      profileImageUrl: profile_image_url
    });

    if (success) {
      res.json({
        success: true,
        message: 'Team member updated successfully'
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Team member not found'
      });
    }
  } catch (error) {
    console.error('Error updating team member:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update team member',
      error: error.message
    });
  }
};

// Delete team member
export const deleteTeamMember = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Team member ID is required'
      });
    }

    const success = await CompanySettingsService.deleteTeamMember(id);

    if (success) {
      res.json({
        success: true,
        message: 'Team member deleted successfully'
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Team member not found'
      });
    }
  } catch (error) {
    console.error('Error deleting team member:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete team member',
      error: error.message
    });
  }
};

// Update company values
export const updateCompanyValues = async (req, res) => {
  try {
    const { values } = req.body;
    
    if (!Array.isArray(values)) {
      return res.status(400).json({
        success: false,
        message: 'Values array is required'
      });
    }

    const success = await CompanySettingsService.updateCompanyValues(values);
    
    if (success) {
      res.json({
        success: true,
        message: 'Company values updated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to update company values'
      });
    }
  } catch (error) {
    console.error('Error updating company values:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update company values',
      error: error.message
    });
  }
};

// Get company values
export const getCompanyValues = async (req, res) => {
  try {
    const rows = await CompanySettingsService.getAllCompanyValues();
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching company values:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch company values', error: error.message });
  }
};

// Upload company logo
export const uploadCompanyLogo = async (req, res) => {
  try {
    // This would typically handle file upload logic
    // For now, we'll just update the setting with the provided URL
    const { logoUrl } = req.body;
    
    if (!logoUrl) {
      return res.status(400).json({
        success: false,
        message: 'Logo URL is required'
      });
    }

    const success = await CompanySettingsService.updateSetting('company_logo_url', logoUrl);
    
    if (success) {
      res.json({
        success: true,
        message: 'Company logo updated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to update company logo'
      });
    }
  } catch (error) {
    console.error('Error uploading company logo:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload company logo',
      error: error.message
    });
  }
};

// Upload company logo file to logoImage folder and update setting
export const uploadCompanyLogoFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    const fileUrl = `/logoImage/${req.file.filename}`;
    await CompanySettingsService.updateSetting('company_logo_url', fileUrl, 'branding', 'image');
    await CompanySettingsService.updateSetting('company_logo', fileUrl, 'branding', 'image');
    return res.json({ success: true, url: fileUrl });
  } catch (error) {
    console.error('Error uploading company logo file:', error);
    res.status(500).json({ success: false, message: 'Failed to upload company logo', error: error.message });
  }
};

// Upload/update team member profile image to memberImage folder, optionally update member if id provided
export const uploadTeamMemberImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    const { id } = req.params;
    const fileUrl = `/memberImage/${req.file.filename}`;
    if (id && id !== 'new') {
      await CompanySettingsService.setTeamMemberImage(id, fileUrl);
    }
    return res.json({ success: true, url: fileUrl });
  } catch (error) {
    console.error('Error uploading team member image:', error);
    res.status(500).json({ success: false, message: 'Failed to upload member image', error: error.message });
  }
};
