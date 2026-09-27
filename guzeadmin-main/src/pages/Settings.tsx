import { API_BASE_URL } from "../config/api";
import { GuzeAddButton, Sidebar } from "../components";
import { useState, useEffect, useRef } from "react";
import { useConfirmDialog } from "../hooks/useConfirmDialog";
import { 
  HiOutlineCog6Tooth, 
  HiOutlineShieldCheck, 
  HiOutlineBuildingOffice2,
  HiOutlineQuestionMarkCircle,
  HiOutlineChevronDown,
  HiOutlineChevronRight,
  HiOutlineDocumentText,
  HiOutlinePaintBrush as HiPaintBrush,
  HiOutlineInformationCircle
} from "react-icons/hi2";
// @ts-ignore
import CompanySettingsService from "../services/companySettingsService";
// @ts-ignore
import HelpCenterService from "../services/helpCenterService";
import { useCompanySettings } from "../context/CompanySettingsContext";
import { getCustomSettingsComponent } from "../utils/customSettingsRegistry";
import { toAbsoluteMediaUrl } from "../utils/url";
import defaultLogo from "../assets/img/img-guze-menu-logo.png";

// Type definitions
interface ContactInfoItem {
  id?: number;
  value: string;
  display_name?: string;
  is_primary?: boolean;
  is_active?: boolean;
  sort_order?: number;
}

interface ContactInfo {
  [key: string]: ContactInfoItem;
}

interface FaqItem {
  id: number;
  localTitle: string;
  localContent: string;
  title?: string;
  content?: string;
  is_active: boolean;
}

interface EditingItems {
  [key: string]: boolean;
}

interface SavingItems {
  [key: string]: boolean;
}

// Lightweight rich text editor using contenteditable with enforced LTR and caret management
const RichTextEditor = ({ value, onChange, placeholder = '' }: { value: string; onChange: (html: string) => void; placeholder?: string }) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const isSyncingRef = useRef(false);
  const [textColor, setTextColor] = useState<string>("#000000");
  const [fontSize, setFontSize] = useState<string>('3'); // 1-7 mapping used by execCommand('fontSize')

  const placeCaretAtEnd = (el: HTMLElement) => {
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false); // move to end
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch {}
  };

  const ensureLTR = () => {
    const el = editorRef.current;
    if (!el) return;
    el.setAttribute('dir', 'ltr');
    el.style.direction = 'ltr';
    el.style.textAlign = 'left';
    (el.style as any).unicodeBidi = 'plaintext';
  };

  const sanitizeBidi = (text: string) => text.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\u061C]/g, '');

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const data = e.clipboardData.getData('text/plain');
    const clean = sanitizeBidi(data);
    document.execCommand('insertText', false, clean);
    const el = editorRef.current;
    if (el) placeCaretAtEnd(el);
  };

  const exec = (command: string, valueArg?: string) => {
    document.execCommand(command, false, valueArg);
    ensureLTR();
    const el = editorRef.current;
    if (el) placeCaretAtEnd(el);
  };

  // Initialize content and keep in sync with external changes without disrupting caret
  useEffect(() => {
    ensureLTR();
    const el = editorRef.current;
    if (!el) return;
    // Only update DOM if external value differs from current innerHTML
    if (value !== el.innerHTML) {
      isSyncingRef.current = true;
      el.innerHTML = value || (placeholder ? `<p class=\"text-gray-400\">${placeholder}</p>` : '');
      // After setting externally, place caret at end once
      placeCaretAtEnd(el);
      // Allow subsequent input events
      setTimeout(() => { isSyncingRef.current = false; }, 0);
    }
  }, [value, placeholder]);

  return (
    <div className="w-full" dir="ltr">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <button type="button" onClick={() => exec('bold')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">B</button>
        <button type="button" onClick={() => exec('italic')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white"><em>I</em></button>
        <button type="button" onClick={() => exec('underline')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white"><u>U</u></button>
        <button type="button" onClick={() => exec('insertUnorderedList')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">? List</button>
        <button type="button" onClick={() => exec('insertOrderedList')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">1. List</button>
        <button type="button" onClick={() => exec('formatBlock', 'H2')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">H2</button>
        <button type="button" onClick={() => exec('formatBlock', 'H3')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">H3</button>
        <button type="button" onClick={() => exec('removeFormat')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">Clear</button>
        <div className="h-5 w-px bg-gray-300 dark:bg-gray-600 mx-1" />
        <label className="text-xs text-gray-600 dark:text-gray-300">Color</label>
        <input
          type="color"
          value={textColor}
          onChange={(e) => {
            const val = e.target.value;
            setTextColor(val);
            exec('foreColor', val);
          }}
          className="w-8 h-8 p-0 border border-primary/30 dark:border-secondary/30 rounded"
          aria-label="Text color"
        />
        <div className="h-5 w-px bg-gray-300 dark:bg-gray-600 mx-1" />
        <label className="text-xs text-gray-600 dark:text-gray-300">Size</label>
        <select
          value={fontSize}
          onChange={(e) => {
            const val = e.target.value;
            setFontSize(val);
            exec('fontSize', val);
          }}
          className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white"
          aria-label="Font size"
        >
          <option value="2">Small</option>
          <option value="3">Normal</option>
          <option value="4">Large</option>
          <option value="5">X-Large</option>
          <option value="6">XX-Large</option>
          <option value="7">Huge</option>
        </select>
      </div>
      <div
        ref={editorRef}
        className="w-full min-h-[180px] max-h-[520px] overflow-y-auto px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white prose prose-sm dark:prose-invert text-left"
        contentEditable
        dir="ltr"
        style={{ direction: 'ltr', textAlign: 'left', unicodeBidi: 'plaintext' as any }}
        suppressContentEditableWarning
        spellCheck={false}
        onPaste={handlePaste}
        onInput={(e) => {
          if (isSyncingRef.current) return; // ignore programmatic updates
          ensureLTR();
          const html = (e.target as HTMLDivElement).innerHTML;
          onChange(html);
        }}
      />
    </div>
  );
};

const Settings = () => {
  const { setLocal, refresh } = useCompanySettings();
  const { confirm, confirmDialog } = useConfirmDialog();
  const [logoFileName, setLogoFileName] = useState<string>('');
  const [activeSection, setActiveSection] = useState('company');
  const [activeTab, setActiveTab] = useState('company-info');
  const [expandedDropdowns, setExpandedDropdowns] = useState<{
    [key: string]: boolean;
  }>({
    company: true,
    services: false,
    support: false
  });

  // Data state
  const [, setCompanyData] = useState({
    settings: {},
    contactInfo: {},
    socialMedia: {},
    teamMembers: [],
    values: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Form state for different sections
  const [companyInfo, setCompanyInfo] = useState({
    company_name: 'GUZE',
    founded_year: '2020',
    company_description: '',
    mission_statement: '',
    vision_statement: '',
    company_logo_url: '',
    company_size: '10-50',
    company_tagline: 'Express Your Unique Style'
  });

  const [contactInfo, setContactInfo] = useState<ContactInfo>({});
  const [contactInfoLoading, setContactInfoLoading] = useState(false);
  const [originalContactInfo, setOriginalContactInfo] = useState<ContactInfo>({});

  const [socialMedia, setSocialMedia] = useState({
    whatsapp: { phone: '+250788000000' },
    instagram: { username: 'guze_official', profileUrl: 'https://instagram.com/guze_official' },
    facebook: { username: 'guze.official', profileUrl: 'https://facebook.com/guze.official' },
    twitter: { username: 'guze_official', profileUrl: 'https://twitter.com/guze_official' },
    linkedin: { username: 'guze', profileUrl: 'https://linkedin.com/company/guze' }
  });

  const [teamMembers, setTeamMembers] = useState([
    { id: 1, name: 'Alex Johnson', role: 'Founder & Creative Director', email: 'alex@guze.com', phone: '+1 (555) 123-4567', bio: '', profile_image_url: '' },
    { id: 2, name: 'Sarah Chen', role: 'Lead Designer', email: 'sarah@guze.com', phone: '+1 (555) 123-4568', bio: '', profile_image_url: '' },
    { id: 3, name: 'Marcus Rodriguez', role: 'Production Manager', email: 'marcus@guze.com', phone: '+1 (555) 123-4569', bio: '', profile_image_url: '' },
    { id: 4, name: 'Emma Thompson', role: 'Customer Experience Lead', email: 'emma@guze.com', phone: '+1 (555) 123-4570', bio: '', profile_image_url: '' }
  ]);

  const [companyValues, setCompanyValues] = useState([
    { name: 'Creativity', description: 'We believe in pushing boundaries and exploring new possibilities in design.', is_active: true },
    { name: 'Quality', description: 'We are committed to delivering exceptional craftsmanship in every product.', is_active: true },
    { name: 'Innovation', description: 'We continuously seek new ways to enhance our services and products.', is_active: true },
    { name: 'Customer Focus', description: 'Our customers are at the heart of everything we do.', is_active: true },
    { name: 'Sustainability', description: 'We are committed to environmentally responsible practices.', is_active: false }
  ]);

  // Help Center data
  const [helpCenterData, setHelpCenterData] = useState({
    introduction: null as any,
    faqs: [] as FaqItem[]
  });
  const [helpCenterLoading, setHelpCenterLoading] = useState(false);
  const [editingItems, setEditingItems] = useState<EditingItems>({});
  const [savingItems, setSavingItems] = useState<SavingItems>({});
  
  // Local editing states for batch updates
  const [localIntroduction, setLocalIntroduction] = useState('');
  const [localFaqs, setLocalFaqs] = useState<FaqItem[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [tosContent, setTosContent] = useState(
    "These Terms of Service govern your use of GUZE's custom design services. By using our services, you agree to be bound by these terms. Please read them carefully before making any purchases or using our platform."
  );
  const [serviceAgreement, setServiceAgreement] = useState(
    "All custom orders are subject to our design approval process. We reserve the right to refuse service for inappropriate or offensive content requests."
  );

  // Terms sections
  const [acceptanceOfTerms, setAcceptanceOfTerms] = useState('');
  const [useLicense, setUseLicense] = useState('');
  const [userAccounts, setUserAccounts] = useState('');
  const [prohibitedUses, setProhibitedUses] = useState('');
  const [contentPolicy, setContentPolicy] = useState('');
  const [privacyPolicySection, setPrivacyPolicySection] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [refundPolicy, setRefundPolicy] = useState('');
  const [disclaimer, setDisclaimer] = useState('');
  const [governingLaw, setGoverningLaw] = useState('');
  const [changesToTerms, setChangesToTerms] = useState('');

  // Legal sections
  const [legalOverview, setLegalOverview] = useState('');
  const [legalCopyright, setLegalCopyright] = useState('');
  const [legalTrademark, setLegalTrademark] = useState('');
  const [legalDataProtection, setLegalDataProtection] = useState('');
  const [legalLimitation, setLegalLimitation] = useState('');
  const [legalIndemnification, setLegalIndemnification] = useState('');
  const [legalDisputeResolution, setLegalDisputeResolution] = useState('');

  // Load company data on component mount
  useEffect(() => {
    loadCompanyData();
    loadHelpCenterData();
    loadContactInfo();
  }, []);

  // Helper function to check if a field has been modified
  const isFieldModified = (fieldName: string) => {
    const current = contactInfo[fieldName]?.value || '';
    const original = originalContactInfo[fieldName]?.value || '';
    return current !== original && current !== '';
  };

  const loadContactInfo = async () => {
    try {
      setContactInfoLoading(true);
      setSaveMessage('?? Loading contact information...');
      
      const response = await fetch(`${API_BASE_URL}/contactinfo`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data?.success && data?.data) {
        // Transform array to object for easier form handling
        const contactMap: ContactInfo = {};
        data.data.forEach((contact: any) => {
          contactMap[contact.contact_type] = {
            id: contact.id,
            value: contact.contact_value,
            display_name: contact.display_name,
            is_primary: contact.is_primary,
            is_active: contact.is_active,
            sort_order: contact.sort_order
          };
        });
        setContactInfo(contactMap);
        setOriginalContactInfo(JSON.parse(JSON.stringify(contactMap))); // Deep copy for comparison
        setSaveMessage('? Contact information loaded successfully!');
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        throw new Error(data?.message || 'Failed to load contact information');
      }
      } catch (error) {
        console.error('Error loading contact info:', error);
        setSaveMessage(`? Error loading contact information: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setContactInfoLoading(false);
    }
  };

  const loadHelpCenterData = async () => {
    try {
      setHelpCenterLoading(true);
      setSaveMessage('?? Loading help center data...');
      
      const response = await HelpCenterService.getAllContent();
      
      if (response.success) {
        const data = response.data;
        const introduction = data.find((item: any) => item.section_type === 'introduction');
        const faqs = data.filter((item: any) => item.section_type === 'faq').sort((a: any, b: any) => a.sort_order - b.sort_order);
        
        setHelpCenterData({
          introduction,
          faqs
        });
        
        // Update local editing states
        setLocalIntroduction(introduction?.content || '');
        setLocalFaqs(faqs.map((faq: any) => ({
          ...faq,
          localContent: faq.content || '',
          localTitle: faq.title || ''
        })));
        setHasUnsavedChanges(false);
        
        setSaveMessage('? Help center data loaded successfully!');
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        throw new Error(response.message || 'Failed to load help center data');
      }
    } catch (error) {
      console.error('Error loading help center data:', error);
      setSaveMessage(`? Error loading help center data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setHelpCenterLoading(false);
    }
  };

  // Helper function to update FAQ item with loading state
  const updateFaqItem = async (itemId: number, updateData: any) => {
    try {
      setSavingItems(prev => ({ ...prev, [itemId]: true }));
      
      const response = await HelpCenterService.updateItem(itemId, updateData);
      
      if (response.success) {
        setSaveMessage('? FAQ item updated successfully!');
        // Auto-refresh after update
        await loadHelpCenterData();
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        throw new Error(response.message || 'Failed to update FAQ item');
      }
    } catch (error) {
      console.error('Error updating FAQ item:', error);
      setSaveMessage(`? Error updating FAQ item: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSavingItems(prev => ({ ...prev, [itemId]: false }));
    }
  };

  // Helper function to create new FAQ item
  const createFaqItem = async (itemData: any) => {
    try {
      setHelpCenterLoading(true);
      setSaveMessage('?? Creating new FAQ item...');
      
      const response = await HelpCenterService.createItem(itemData);
      
      if (response.success) {
        setSaveMessage('? New FAQ item created successfully!');
        await loadHelpCenterData();
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        throw new Error(response.message || 'Failed to create FAQ item');
      }
    } catch (error) {
      console.error('Error creating FAQ item:', error);
      setSaveMessage(`? Error creating FAQ item: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setHelpCenterLoading(false);
    }
  };

  // Helper function to delete FAQ item
  const deleteFaqItem = async (itemId: number) => {
    try {
      setSavingItems(prev => ({ ...prev, [itemId]: true }));
      
      const response = await HelpCenterService.deleteItem(itemId);
      
      if (response.success) {
        setSaveMessage('? FAQ item deleted successfully!');
        await loadHelpCenterData();
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        throw new Error(response.message || 'Failed to delete FAQ item');
      }
    } catch (error) {
      console.error('Error deleting FAQ item:', error);
      setSaveMessage(`? Error deleting FAQ item: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSavingItems(prev => ({ ...prev, [itemId]: false }));
    }
  };

  // Helper function to reorder FAQ items
  const reorderFaqItems = async (fromIndex: number, toIndex: number) => {
    try {
      setHelpCenterLoading(true);
      setSaveMessage('?? Reordering FAQ items...');
      
      const newFaqs = [...helpCenterData.faqs];
      const [movedItem] = newFaqs.splice(fromIndex, 1);
      newFaqs.splice(toIndex, 0, movedItem);
      
      // Update sort_order for all items
      const items = newFaqs.map((faq, index) => ({
        id: faq.id,
        title: faq.title,
        content: faq.content,
        sort_order: index + 1,
        is_active: true
      }));
      
      await HelpCenterService.updateMultipleItems(items);
      await loadHelpCenterData();
      setSaveMessage('? FAQ items reordered successfully!');
    } catch (error) {
      console.error('Error reordering FAQ items:', error);
      setSaveMessage(`? Error reordering FAQ items: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setHelpCenterLoading(false);
    }
  };

  // Handle local changes
  const handleIntroductionChange = (content: string) => {
    setLocalIntroduction(content);
    setHasUnsavedChanges(true);
  };

  const handleFaqContentChange = (faqId: number, content: string) => {
    setLocalFaqs(prev => prev.map(faq => 
      faq.id === faqId ? { ...faq, localContent: content } : faq
    ));
    setHasUnsavedChanges(true);
  };

  const handleFaqTitleChange = (faqId: number, title: string) => {
    setLocalFaqs(prev => prev.map(faq => 
      faq.id === faqId ? { ...faq, localTitle: title } : faq
    ));
    setHasUnsavedChanges(true);
  };

  // Batch update all changes
  const updateAllHelpCenterData = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('?? Updating Help Center data...');
      
      const updates = [];
      
      // Update introduction
      if (helpCenterData.introduction) {
        if (localIntroduction !== helpCenterData.introduction.content) {
          updates.push(HelpCenterService.updateItem(helpCenterData.introduction.id, { content: localIntroduction }));
        }
      } else if (localIntroduction.trim()) {
        updates.push(HelpCenterService.createItem({
          section_type: 'introduction',
          title: 'Welcome to Help Center',
          content: localIntroduction,
          sort_order: 0
        }));
      }
      
      // Update FAQs
      for (const localFaq of localFaqs) {
        const originalFaq = helpCenterData.faqs.find(faq => faq.id === localFaq.id);
        if (originalFaq) {
          const hasChanges = 
            localFaq.localContent !== originalFaq.content || 
            localFaq.localTitle !== originalFaq.title;
          
          if (hasChanges) {
            updates.push(HelpCenterService.updateItem(localFaq.id, {
              title: localFaq.localTitle,
              content: localFaq.localContent
            }));
          }
        }
      }
      
      // Execute all updates
      await Promise.all(updates);
      
      // Reload data to get fresh state
      await loadHelpCenterData();
      
      setSaveMessage('? Help Center updated successfully! All changes have been saved.');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      console.error('Error updating Help Center:', error);
      setSaveMessage(`? Error updating Help Center: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const loadCompanyData = async () => {
    try {
      setIsLoading(true);
      const response = await CompanySettingsService.getCompanyProfile();
      
      if (response.success) {
        const data = response.data;
        setCompanyData(data);
        
        // Update form states with loaded data
        if (data.settings) {
          setCompanyInfo(prev => ({
            ...prev,
            company_name: data.settings.basic_info?.company_name?.value || prev.company_name,
            founded_year: data.settings.basic_info?.founded_year?.value || prev.founded_year,
            company_description: data.settings.basic_info?.company_description?.value || prev.company_description,
            mission_statement: data.settings.basic_info?.mission_statement?.value || prev.mission_statement,
            vision_statement: data.settings.basic_info?.vision_statement?.value || prev.vision_statement,
            company_logo_url: data.settings.branding?.company_logo_url?.value || prev.company_logo_url,
            company_size: data.settings.basic_info?.company_size?.value || prev.company_size,
            company_tagline: data.settings.basic_info?.company_tagline?.value || prev.company_tagline,
            privacy_content: data.settings.policies?.privacy_content?.value || (prev as any).privacy_content || ''
          }));

          // Terms / Legal policies mapping
          const policies = data.settings.policies || {};

          // Terms sections
          setTosContent(policies.terms_of_service?.value || tosContent);
          setAcceptanceOfTerms(policies.terms_acceptance_of_terms?.value || '');
          setUseLicense(policies.terms_use_license?.value || '');
          setUserAccounts(policies.terms_user_accounts?.value || '');
          setProhibitedUses(policies.terms_prohibited_uses?.value || '');
          setContentPolicy(policies.terms_content_policy?.value || '');
          setPrivacyPolicySection(policies.terms_privacy_policy_section?.value || '');
          setPaymentTerms(policies.terms_payment_terms?.value || '');
          setRefundPolicy(policies.terms_refund_policy?.value || '');
          setDisclaimer(policies.terms_disclaimer?.value || '');
          setGoverningLaw(policies.terms_governing_law?.value || '');
          setChangesToTerms(policies.terms_changes_to_terms?.value || '');

          // Legal sections
          setLegalOverview(policies.legal_overview?.value || '');
          setLegalCopyright(policies.legal_copyright?.value || '');
          setLegalTrademark(policies.legal_trademark?.value || '');
          setLegalDataProtection(policies.legal_data_protection?.value || '');
          setLegalLimitation(policies.legal_limitation_of_liability?.value || '');
          setLegalIndemnification(policies.legal_indemnification?.value || '');
          setLegalDisputeResolution(policies.legal_dispute_resolution?.value || '');
        }

        if (data.contactInfo) {
          setContactInfo(prev => ({
            ...prev,
            email: data.contactInfo.email?.value || prev.email,
            phone: data.contactInfo.phone?.value || prev.phone,
            website: data.contactInfo.website?.value || prev.website,
            business_hours: data.contactInfo.business_hours?.value || prev.business_hours,
            address: data.contactInfo.address?.value || prev.address,
            support_email: data.contactInfo.support_email?.value || prev.support_email,
            sales_email: data.contactInfo.sales_email?.value || prev.sales_email,
            press_email: data.contactInfo.press_email?.value || prev.press_email,
            emergency_contact: data.contactInfo.emergency_contact?.value || prev.emergency_contact
          }));
        }

        if (data.socialMedia) {
          setSocialMedia(prev => ({
            ...prev,
            whatsapp: {
              phone: data.socialMedia.whatsapp?.username || (data.socialMedia.whatsapp?.url?.replace(/[^0-9+]/g, '') || prev.whatsapp.phone)
            },
            instagram: {
              username: data.socialMedia.instagram?.username || prev.instagram.username,
              profileUrl: data.socialMedia.instagram?.url || prev.instagram.profileUrl
            },
            facebook: {
              username: data.socialMedia.facebook?.username || prev.facebook.username,
              profileUrl: data.socialMedia.facebook?.url || prev.facebook.profileUrl
            },
            twitter: {
              username: data.socialMedia.twitter?.username || prev.twitter.username,
              profileUrl: data.socialMedia.twitter?.url || prev.twitter.profileUrl
            },
            linkedin: {
              username: data.socialMedia.linkedin?.username || prev.linkedin.username,
              profileUrl: data.socialMedia.linkedin?.url || prev.linkedin.profileUrl
            }
          }));
        }

        if (data.teamMembers) {
          setTeamMembers(data.teamMembers);
        }

        if (data.values) {
          setCompanyValues(data.values);
        }
      }
    } catch (error: any) {
      if (error?.status === 401) {
        setSaveMessage('Session expired. Please log in again.');
      } else {
        console.error('Error loading company data:', error);
        setSaveMessage('Error loading company data. Please refresh the page.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const saveCompanySettings = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('');

      // Save company info settings
      const settingsToSave = {
        company_name: companyInfo.company_name,
        founded_year: companyInfo.founded_year,
        company_description: companyInfo.company_description,
        mission_statement: companyInfo.mission_statement,
        vision_statement: companyInfo.vision_statement,
        company_logo_url: companyInfo.company_logo_url,
        company_size: companyInfo.company_size,
        company_tagline: companyInfo.company_tagline,
        privacy_content: (companyInfo as any).privacy_content || ''
      };

      await CompanySettingsService.updateCompanySettings(settingsToSave);
      setLocal({
        companyName: settingsToSave.company_name,
        companyTagline: settingsToSave.company_tagline,
        logoUrl: settingsToSave.company_logo_url,
      });
      setSaveMessage('Company settings saved successfully!');
    } catch (error) {
      console.error('Error saving company settings:', error);
      setSaveMessage('Error saving company settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveContactInfo = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('?? Saving contact information...');

      // Transform contactInfo object to the format expected by backend
      const contactData: any = {};
      Object.keys(contactInfo).forEach(key => {
        const contact = contactInfo[key];
        if (contact && contact.value) { // Only include contacts with values
          contactData[key] = {
            value: contact.value || '',
            display_name: contact.display_name || null,
            is_primary: contact.is_primary || false,
            is_active: contact.is_active !== undefined ? contact.is_active : true
          };
        }
      });

      console.log('Sending contact data:', contactData);

      const response = await fetch(`${API_BASE_URL}/contactinfo/bulk/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ contactInfo: contactData })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data?.success) {
        setSaveMessage('? Contact information saved successfully!');
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        throw new Error(data?.message || 'Failed to save contact information');
      }
    } catch (error) {
      console.error('Error saving contact info:', error);
      setSaveMessage(`? Error saving contact information: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const saveSocialMedia = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('');

      // Transform payload expected by backend
      const payload = {
        whatsapp: { phone: socialMedia.whatsapp.phone },
        instagram: { username: socialMedia.instagram.username, url: socialMedia.instagram.profileUrl },
        facebook: { username: socialMedia.facebook.username, url: socialMedia.facebook.profileUrl },
        twitter: { username: socialMedia.twitter.username, url: socialMedia.twitter.profileUrl },
        linkedin: { username: socialMedia.linkedin.username, url: socialMedia.linkedin.profileUrl }
      };

      await CompanySettingsService.updateSocialMediaLinks(payload);
      setLocal({
        socialMedia: {
          whatsapp: { phone: payload.whatsapp.phone },
          instagram: { username: payload.instagram.username, url: payload.instagram.url },
          facebook: { username: payload.facebook.username, url: payload.facebook.url },
          twitter: { username: payload.twitter.username, url: payload.twitter.url },
          linkedin: { username: payload.linkedin.username, url: payload.linkedin.url },
        }
      });
      setSaveMessage('Social media links saved successfully!');
    } catch (error) {
      console.error('Error saving social media:', error);
      setSaveMessage('Error saving social media links. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveTeamMembers = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('');

      // Update each team member
      for (const member of teamMembers) {
        if (member.id) {
          await CompanySettingsService.updateTeamMember(member.id, member);
        } else {
          await CompanySettingsService.addTeamMember(member);
        }
      }

      setSaveMessage('Team members saved successfully!');
    } catch (error) {
      console.error('Error saving team members:', error);
      setSaveMessage('Error saving team members. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveCompanyValues = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('');

      await CompanySettingsService.updateCompanyValues(companyValues);
      setSaveMessage('Company values saved successfully!');
    } catch (error) {
      console.error('Error saving company values:', error);
      setSaveMessage('Error saving company values. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    switch (activeTab) {
      case 'company-info':
        await saveCompanySettings();
        break;
      case 'contact':
        await saveContactInfo();
        await saveSocialMedia();
        break;
      case 'team':
        await saveTeamMembers();
        break;
      case 'values':
        await saveCompanyValues();
        break;
      default:
        await saveCompanySettings();
    }
  };

  const toggleDropdown = (section: string) => {
    setExpandedDropdowns(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const settingsSections = [
    {
      id: 'company',
      title: 'Company',
      icon: HiOutlineBuildingOffice2,
      color: 'text-blue-600',
      items: [
        { id: 'about-us', title: 'About Us', icon: HiOutlineDocumentText },
      ]
    },
  
    {
      id: 'support',
      title: 'Support',
      icon: HiOutlineQuestionMarkCircle,
      color: 'text-purple-600',
      items: [
        { id: 'help-center', title: 'Help Center', icon: HiOutlineInformationCircle },
        { id: 'terms-of-service', title: 'Terms of Service', icon: HiOutlineDocumentText },
        { id: 'legal', title: 'Legal', icon: HiOutlineShieldCheck },
      ]
    },
    {
      id: 'custom',
      title: 'Custom',
      icon: HiOutlineCog6Tooth,
      color: 'text-teal-600',
      items: [
        { id: 'custom-section', title: 'Your Component', icon: HiOutlineDocumentText },
      ]
    }
  ];

  if (isLoading) {
    return (
      <div className="guze-page flex w-full min-w-0 items-center justify-center py-12 sm:py-16">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading company settings...</p>
        </div>
      </div>
    );
  }

  return (
    <>
    <div className="guze-page w-full min-w-0">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <HiOutlineCog6Tooth className="text-3xl text-gray-600 dark:text-gray-400" />
            <h3 className="text-3xl dark:text-secondary text-primary font-bold max-sm:text-2xl">
              Settings
            </h3>
          </div>
          <p className="text-gray-600 dark:text-gray-400 text-lg max-sm:text-base">
            Manage your company settings, services, and support information
          </p>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
          {/* Settings Navigation Sidebar */}
          <div className="h-fit w-full shrink-0 rounded-xl border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-600 dark:bg-primary-dark sm:p-6 lg:w-80">
            <h4 className="text-lg font-bold text-primary dark:text-secondary mb-6">
              Settings Categories
            </h4>
            
            <div className="space-y-2">
              {settingsSections.map((section) => (
                <div key={section.id} className="border border-gray-200 dark:border-gray-600 rounded-lg">
                  <button
                    onClick={() => {
                      toggleDropdown(section.id);
                      setActiveSection(section.id);
                    }}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <section.icon className={`text-xl ${section.color}`} />
                      <span className="font-medium text-primary dark:text-secondary">
                        {section.title}
                      </span>
                    </div>
                    {expandedDropdowns[section.id] ? (
                      <HiOutlineChevronDown className="text-gray-500" />
                    ) : (
                      <HiOutlineChevronRight className="text-gray-500" />
                    )}
                  </button>
                  
                  {expandedDropdowns[section.id] && (
                    <div className="px-4 pb-4 space-y-1">
                      {section.items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => setActiveSection(item.id)}
                          className={`w-full flex items-center gap-3 p-3 text-left rounded-lg transition-colors ${
                            activeSection === item.id
                              ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                              : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-primary dark:text-secondary'
                          }`}
                        >
                          <item.icon className="text-lg" />
                          <span className="text-sm font-medium">{item.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Settings Content */}
          <div className="min-w-0 flex-1">
            {/* Company Settings */}
            {activeSection === 'about-us' && (
              <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                <h4 className="text-xl font-bold text-primary dark:text-secondary mb-6 flex items-center gap-2">
                  <HiOutlineDocumentText className="text-blue-600" />
                  About Us
                </h4>
                
                {/* Tab Navigation */}
                <div className="flex flex-wrap gap-2 mb-6">
                  <button
                    onClick={() => setActiveTab('company-info')}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'company-info'
                        ? 'bg-blue-600 text-white'
                        : 'bg-secondary dark:bg-gray-700 text-primary dark:text-secondary hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    Company Info
                  </button>
                  <button
                    onClick={() => setActiveTab('team')}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'team'
                        ? 'bg-blue-600 text-white'
                        : 'bg-secondary dark:bg-gray-700 text-primary dark:text-secondary hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    Team
                  </button>
                 
                
                  <button
                    onClick={() => setActiveTab('contact')}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'contact'
                        ? 'bg-blue-600 text-white'
                        : 'bg-secondary dark:bg-gray-700 text-primary dark:text-secondary hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    Contact
                  </button>
                </div>

                {/* Tab Content */}
                <div className="space-y-6">
                  {/* Company Info Tab */}
                  {activeTab === 'company-info' && (
                    <div className="space-y-6">
                      {/* Company Logo Section */}
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Company Logo
                    </label>
                        <div className="flex items-center gap-6">
                          <div className="flex-shrink-0">
                            <div className="w-24 h-24 bg-secondary dark:bg-gray-700 rounded-lg border-2 border-dashed border-primary/30 dark:border-secondary/30 flex items-center justify-center overflow-hidden">
                              <img 
                                src={toAbsoluteMediaUrl(companyInfo.company_logo_url) || defaultLogo}
                                alt="Current Logo" 
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
                                  if (nextElement) {
                                    nextElement.style.display = 'flex';
                                  }
                                }}
                              />
                              <div className="hidden flex-col items-center justify-center text-gray-400">
                                <HiOutlineDocumentText className="w-8 h-8 mb-2" />
                                <span className="text-xs">No Logo</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex-1">
                            <div className="space-y-3">
                              <div className="flex gap-3">
                                <label className="cursor-pointer">
                    <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        try {
                                          setLogoFileName(file.name);
                                          // Immediate preview using data URL (avoids blob fetch errors)
                                          await new Promise<void>((resolve, reject) => {
                                            try {
                                              const reader = new FileReader();
                                              reader.onload = () => {
                                                setCompanyInfo(prev => ({ ...prev, company_logo_url: String(reader.result || '') }));
                                                resolve();
                                              };
                                              reader.onerror = () => reject(reader.error);
                                              reader.readAsDataURL(file);
                                            } catch (e) { resolve(); }
                                          });

                                          const form = new FormData();
                                          form.append('logo', file);
                                          setSaveMessage('Uploading logo...');
                                          const token = localStorage.getItem('token');
                                          const res = await fetch(`${API_BASE_URL}/company-settings/logo/upload`, {
                                            method: 'POST',
                                            headers: token ? { 'Authorization': `Bearer ${token}` } : undefined,
                                            body: form
                                          });
                                          const data = await res.json();
                                          if (data?.success && data?.url) {
                                            const freshUrl = `${data.url}${data.url.includes('?') ? '&' : '?'}v=${Date.now()}`;
                                            setCompanyInfo(prev => ({ ...prev, company_logo_url: freshUrl }));
                                            setLocal({ logoUrl: freshUrl });
                                            setSaveMessage('Logo uploaded successfully!');
                                          } else {
                                            setSaveMessage('Failed to upload logo.');
                                          }
                                        } catch (err) {
                                          console.error('Logo upload error:', err);
                                          setSaveMessage('Error uploading logo.');
                                        } finally {
                                          // Allow selecting same file again
                                          try { (e.target as HTMLInputElement).value = ''; } catch {}
                                        }
                                      }
                                    }}
                                  />
                                  <span className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors">
                                    <HiOutlineDocumentText className="w-4 h-4 mr-2" />
                                    Upload New Logo
                                  </span>
                                </label>
                                {logoFileName && (
                                  <span className="text-xs text-gray-600 dark:text-gray-300 self-center">{logoFileName}</span>
                                )}
                                <button onClick={() => setCompanyInfo(prev => ({ ...prev, company_logo_url: '' }))} className="inline-flex items-center px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm font-medium rounded-lg transition-colors">
                                  <HiOutlineDocumentText className="w-4 h-4 mr-2" />
                                  Remove Logo
                                </button>
                  </div>
                              <p className="text-xs text-primary/70 dark:text-secondary/80">
                                Recommended size: 200x200px. Supported formats: PNG, JPG, SVG. Max file size: 2MB.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Company Name
                    </label>
                    <input
                      type="text"
                            value={companyInfo.company_name}
                            onChange={(e) => setCompanyInfo(prev => ({ ...prev, company_name: e.target.value }))}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                            Founded Year
                    </label>
                          <input
                            type="number"
                            value={companyInfo.founded_year}
                            onChange={(e) => setCompanyInfo(prev => ({ ...prev, founded_year: e.target.value }))}
                            min="1900"
                            max="2025"
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  </div>

                    

                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Company Description
                    </label>
                    <textarea
                      rows={4}
                          value={companyInfo.company_description}
                          onChange={(e) => setCompanyInfo(prev => ({ ...prev, company_description: e.target.value }))}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                      
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Mission Statement
                    </label>
                    <textarea
                      rows={3}
                          value={companyInfo.mission_statement}
                          onChange={(e) => setCompanyInfo(prev => ({ ...prev, mission_statement: e.target.value }))}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Vision Statement
                    </label>
                    <textarea
                          rows={3}
                          value={companyInfo.vision_statement}
                          onChange={(e) => setCompanyInfo(prev => ({ ...prev, vision_statement: e.target.value }))}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>

              </div>
            )}
                  {/* Team Tab */}
                  {activeTab === 'team' && (
                <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <h5 className="text-lg font-semibold text-primary dark:text-secondary">Team Members</h5>
                        <GuzeAddButton
                          size="sm"
                          label="Add team member"
                          onClick={() =>
                            setTeamMembers((prev) => [
                              ...prev,
                              {
                                id: undefined as any,
                                name: "",
                                role: "",
                                email: "",
                                phone: "",
                                bio: "",
                                profile_image_url: "",
                              },
                            ])
                          }
                        />
                      </div>
                      
                      <div className="guze-table-scroll table-responsive">
                        <div className="guze-table-scroll"><table className="guze-table">
                          <thead>
                            <tr className="bg-gray-50 dark:bg-gray-700">
                              <th className="border border-primary/30 dark:border-secondary/30 px-4 py-2 text-left text-sm font-medium text-primary dark:text-secondary">Profile Image</th>
                              <th className="border border-primary/30 dark:border-secondary/30 px-4 py-2 text-left text-sm font-medium text-primary dark:text-secondary">Name</th>
                              <th className="border border-primary/30 dark:border-secondary/30 px-4 py-2 text-left text-sm font-medium text-primary dark:text-secondary">Role</th>
                              <th className="border border-primary/30 dark:border-secondary/30 px-4 py-2 text-left text-sm font-medium text-primary dark:text-secondary">Email</th>
                              <th className="border border-primary/30 dark:border-secondary/30 px-4 py-2 text-left text-sm font-medium text-primary dark:text-secondary">Phone</th>
                              <th className="border border-primary/30 dark:border-secondary/30 px-4 py-2 text-left text-sm font-medium text-primary dark:text-secondary">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {teamMembers.map((member, idx) => (
                              <tr key={member.id || `member-${idx}`}>
                                <td className="border border-primary/30 dark:border-secondary/30 px-4 py-2">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-secondary dark:bg-gray-700 rounded-full border-2 border-dashed border-primary/30 dark:border-secondary/30 flex items-center justify-center overflow-hidden">
                                      {member.profile_image_url ? (
                                        <img 
                                          src={toAbsoluteMediaUrl(member.profile_image_url)}
                                          alt={member.name || 'Team member'} 
                                          className="w-full h-full object-cover"
                                          onError={(e) => {
                                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                                          }}
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center text-white text-lg font-bold bg-gradient-to-br from-blue-500 to-purple-600">
                                          {(member.name || 'U').substring(0,1).toUpperCase()}
                </div>
                                      )}
                                    </div>
                                    <div className="flex flex-col gap-1">
                                      <label className="cursor-pointer">
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              try {
                                                // Instant preview using data URL
                                                await new Promise<void>((resolve, reject) => {
                                                  try {
                                                    const reader = new FileReader();
                                                    reader.onload = () => {
                                                      setTeamMembers(prev => prev.map((m, i) => i === idx ? { ...m, profile_image_url: String(reader.result || '') } : m));
                                                      resolve();
                                                    };
                                                    reader.onerror = () => reject(reader.error);
                                                    reader.readAsDataURL(file);
                                                  } catch (e) { resolve(); }
                                                });

                                                const form = new FormData();
                                                form.append('image', file);
                                                const memberId = member.id ? String(member.id) : 'new';
                                                const token = localStorage.getItem('token');
                                                const res = await fetch(`${API_BASE_URL}/company-settings/team/${memberId}/image`, {
                                                  method: 'POST',
                                                  headers: token ? { 'Authorization': `Bearer ${token}` } : undefined,
                                                  body: form
                                                });
                                                const data = await res.json();
                                                if (data?.success && data?.url) {
                                                  const freshUrl = `${data.url}${data.url.includes('?') ? '&' : '?'}v=${Date.now()}`;
                                                  setTeamMembers(prev => prev.map((m, i) => i === idx ? { ...m, profile_image_url: freshUrl } : m));
                                                  setSaveMessage('Profile image uploaded. Don\'t forget to Save member.');
                                                } else {
                                                  setSaveMessage('Failed to upload profile image.');
                                                }
                                              } catch (err) {
                                                console.error('Member image upload error:', err);
                                                setSaveMessage('Error uploading profile image.');
                                              }
                                            }
                                          }}
                                        />
                                        <span className="text-xs text-blue-600 hover:text-blue-800 cursor-pointer">Upload</span>
                                      </label>
                                      {member.profile_image_url && (
                                        <button onClick={() => setTeamMembers(prev => prev.map((m, i) => i === idx ? { ...m, profile_image_url: '' } : m))} className="text-xs text-red-600 hover:text-red-800">Remove</button>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="border border-primary/30 dark:border-secondary/30 px-4 py-2">
                                  <input
                                    type="text"
                                    value={member.name}
                                    onChange={(e) => setTeamMembers(prev => prev.map((m, i) => i === idx ? { ...m, name: e.target.value } : m))}
                                    className="w-full px-2 py-1 border border-primary/30 dark:border-secondary/30 rounded dark:bg-gray-700 dark:text-white"
                                  />
                                </td>
                                <td className="border border-primary/30 dark:border-secondary/30 px-4 py-2">
                                  <input
                                    type="text"
                                    value={member.role}
                                    onChange={(e) => setTeamMembers(prev => prev.map((m, i) => i === idx ? { ...m, role: e.target.value } : m))}
                                    className="w-full px-2 py-1 border border-primary/30 dark:border-secondary/30 rounded dark:bg-gray-700 dark:text-white"
                                  />
                                </td>
                                <td className="border border-primary/30 dark:border-secondary/30 px-4 py-2">
                                  <input
                                    type="email"
                                    value={member.email}
                                    onChange={(e) => setTeamMembers(prev => prev.map((m, i) => i === idx ? { ...m, email: e.target.value } : m))}
                                    className="w-full px-2 py-1 border border-primary/30 dark:border-secondary/30 rounded dark:bg-gray-700 dark:text-white"
                                  />
                                </td>
                                <td className="border border-primary/30 dark:border-secondary/30 px-4 py-2">
                                  <input
                                    type="tel"
                                    value={member.phone}
                                    onChange={(e) => setTeamMembers(prev => prev.map((m, i) => i === idx ? { ...m, phone: e.target.value } : m))}
                                    className="w-full px-2 py-1 border border-primary/30 dark:border-secondary/30 rounded dark:bg-gray-700 dark:text-white"
                                  />
                                </td>
                                <td className="border border-primary/30 dark:border-secondary/30 px-4 py-2">
                                  <div className="flex gap-2">
                                    <button onClick={async () => {
                                      try {
                                        setIsSaving(true);
                                        setSaveMessage('');
                                        const m = teamMembers[idx];
                                        if (m.id) {
                                          await CompanySettingsService.updateTeamMember(m.id, m);
                                        } else {
                                          const newId = await CompanySettingsService.addTeamMember(m);
                                          setTeamMembers(prev => prev.map((pm, i) => i === idx ? { ...pm, id: (newId?.data?.id || newId || pm.id) } : pm));
                                        }
                                        setSaveMessage('Team member saved.');
                                      } catch (e) {
                                        console.error('Save team member failed:', e);
                                        setSaveMessage('Error saving team member.');
                                      } finally {
                                        setIsSaving(false);
                                      }
                                    }} className="text-blue-600 hover:text-blue-800 text-sm">Save</button>
                                    <button onClick={async () => {
                                      const m = teamMembers[idx];
                                      if (!m.id) {
                                        setTeamMembers(prev => prev.filter((_, i) => i !== idx));
                                        return;
                                      }
                                      try {
                                        setIsSaving(true);
                                        setSaveMessage('');
                                        await CompanySettingsService.deleteTeamMember(m.id);
                                        setTeamMembers(prev => prev.filter((_, i) => i !== idx));
                                        setSaveMessage('Team member deleted.');
                                      } catch (e) {
                                        console.error('Delete team member failed:', e);
                                        setSaveMessage('Error deleting team member.');
                                      } finally {
                                        setIsSaving(false);
                                      }
                                    }} className="text-red-600 hover:text-red-800 text-sm">Delete</button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        </div>
                      </div>
              </div>
            )}

               


                  {/* Contact Tab */}
                  {activeTab === 'contact' && (
                    <div className="space-y-8">
                      {contactInfoLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-gray-600 dark:text-gray-400">Loading contact information...</p>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Contact Information Status */}
                          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
                            <div className="flex justify-between items-center mb-3">
                              <h6 className="text-sm font-medium text-blue-900 dark:text-blue-100">Contact Information Status</h6>
                              <button
                                onClick={loadContactInfo}
                                disabled={contactInfoLoading}
                                className="text-xs text-blue-600 hover:text-blue-800 disabled:text-gray-400 flex items-center gap-1"
                              >
                                {contactInfoLoading ? (
                                  <>
                                    <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                    Loading...
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    Refresh
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                              {Object.entries(contactInfo).map(([key, contact]) => (
                                <div key={key} className="flex items-center gap-1">
                                  <span className={`w-2 h-2 rounded-full ${contact?.id ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                                  <span className="text-blue-800 dark:text-blue-200 capitalize">{key.replace('_', ' ')}</span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-2 text-xs text-blue-700 dark:text-blue-300">
                              <span className="text-green-600">?</span> Loaded from database | 
                              <span className="text-gray-400 ml-2">?</span> Not set
                            </div>
                            <div className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                              ?? Current values are shown as placeholders. Edit fields to update information.
                            </div>
                            {Object.keys(contactInfo).some(key => isFieldModified(key)) && (
                              <div className="mt-3 p-2 bg-orange-100 dark:bg-orange-900/30 border border-orange-300 dark:border-orange-700 rounded text-xs">
                                <div className="flex items-center gap-1 text-orange-800 dark:text-orange-200">
                                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                  Modified fields: {Object.keys(contactInfo).filter(key => isFieldModified(key)).map(key => key.replace('_', ' ')).join(', ')}
                                </div>
                              </div>
                            )}
                          </div>

                      {/* Basic Contact Information */}
                      <div>
                        <h5 className="text-lg font-semibold text-primary dark:text-secondary mb-4">Basic Contact Information</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                        value={contactInfo.email?.value || ''}
                        onChange={(e) => setContactInfo(prev => ({
                          ...prev,
                          email: { ...prev.email, value: e.target.value }
                        }))}
                        placeholder={contactInfo.email?.value ? `Current: ${contactInfo.email.value}` : 'Enter email address'}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                          isFieldModified('email') 
                            ? 'border-orange-400 bg-orange-50 dark:bg-orange-900/20' 
                            : 'border-primary/30 dark:border-secondary/30'
                        }`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                        value={contactInfo.phone?.value || ''}
                        onChange={(e) => setContactInfo(prev => ({
                          ...prev,
                          phone: { ...prev.phone, value: e.target.value }
                        }))}
                        placeholder={contactInfo.phone?.value ? `Current: ${contactInfo.phone.value}` : 'Enter phone number'}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Website
                    </label>
                    <input
                      type="url"
                        value={contactInfo.website?.value || ''}
                        onChange={(e) => setContactInfo(prev => ({
                          ...prev,
                          website: { ...prev.website, value: e.target.value }
                        }))}
                        placeholder={contactInfo.website?.value ? `Current: ${contactInfo.website.value}` : 'Enter website URL'}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Business Hours
                    </label>
                    <input
                      type="text"
                        value={contactInfo.business_hours?.value || ''}
                        onChange={(e) => setContactInfo(prev => ({
                          ...prev,
                          business_hours: { ...prev.business_hours, value: e.target.value }
                        }))}
                        placeholder={contactInfo.business_hours?.value ? `Current: ${contactInfo.business_hours.value}` : 'Enter business hours'}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Address
                    </label>
                    <textarea
                      rows={3}
                        value={contactInfo.address?.value || ''}
                        onChange={(e) => setContactInfo(prev => ({
                          ...prev,
                          address: { ...prev.address, value: e.target.value }
                        }))}
                        placeholder={contactInfo.address?.value ? `Current: ${contactInfo.address.value}` : 'Enter business address'}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>
                </div>

                      {/* Social Media Links */}
                      <div>
                        <h5 className="text-lg font-semibold text-primary dark:text-secondary mb-4">Social Media</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* WhatsApp - phone number */}
                          <div>
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                              <span className="flex items-center gap-2">
                                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/></svg>
                                WhatsApp Phone
                              </span>
                            </label>
                            <input
                              type="tel"
                              value={socialMedia.whatsapp.phone}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, whatsapp: { phone: e.target.value } }))}
                              placeholder="+2507XXXXXXXX"
                              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
              </div>

                          {/* Instagram */}
                          <div>
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Instagram Username</label>
                            <input
                              type="text"
                              value={socialMedia.instagram.username}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, instagram: { ...prev.instagram, username: e.target.value } }))}
                              placeholder="guze_official"
                              className="w-full mb-2 px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Instagram Profile URL</label>
                            <input
                              type="url"
                              value={socialMedia.instagram.profileUrl}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, instagram: { ...prev.instagram, profileUrl: e.target.value } }))}
                              placeholder="https://instagram.com/guze_official"
                              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                          </div>

                          {/* Facebook */}
                          <div>
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Facebook Username</label>
                            <input
                              type="text"
                              value={socialMedia.facebook.username}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, facebook: { ...prev.facebook, username: e.target.value } }))}
                              placeholder="guze.official"
                              className="w-full mb-2 px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Facebook Profile URL</label>
                            <input
                              type="url"
                              value={socialMedia.facebook.profileUrl}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, facebook: { ...prev.facebook, profileUrl: e.target.value } }))}
                              placeholder="https://facebook.com/guze.official"
                              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                          </div>

                          {/* Twitter */}
                          <div>
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Twitter Username</label>
                            <input
                              type="text"
                              value={socialMedia.twitter.username}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, twitter: { ...prev.twitter, username: e.target.value } }))}
                              placeholder="guze_official"
                              className="w-full mb-2 px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Twitter Profile URL</label>
                            <input
                              type="url"
                              value={socialMedia.twitter.profileUrl}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, twitter: { ...prev.twitter, profileUrl: e.target.value } }))}
                              placeholder="https://twitter.com/guze_official"
                              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                          </div>

                          {/* LinkedIn */}
                          <div>
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">LinkedIn Username</label>
                            <input
                              type="text"
                              value={socialMedia.linkedin.username}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, linkedin: { ...prev.linkedin, username: e.target.value } }))}
                              placeholder="guze"
                              className="w-full mb-2 px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-700 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">LinkedIn Profile URL</label>
                            <input
                              type="url"
                              value={socialMedia.linkedin.profileUrl}
                              onChange={(e) => setSocialMedia(prev => ({ ...prev, linkedin: { ...prev.linkedin, profileUrl: e.target.value } }))}
                              placeholder="https://linkedin.com/company/guze"
                              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-700 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Username Information */}
                      <div>
                        <h5 className="text-lg font-semibold text-primary dark:text-secondary mb-4">Username Information</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                              Company Username
                    </label>
                            <input
                              type="text"
                              defaultValue="@guze_official"
                              placeholder="@your_company_username"
                              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                              Display Name
                    </label>
                            <input
                              type="text"
                              defaultValue="GUZE Official"
                              placeholder="Your display name"
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                        </div>
                      </div>

                      {/* Additional Contact Methods */}
                      <div>
                        <h5 className="text-lg font-semibold text-primary dark:text-secondary mb-4">Additional Contact Methods</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                              Support Email
                      </label>
                      <input
                              type="email"
                                  value={contactInfo.support_email?.value || ''}
                                  onChange={(e) => setContactInfo(prev => ({
                                    ...prev,
                                    support_email: { ...prev.support_email, value: e.target.value }
                                  }))}
                                  placeholder={contactInfo.support_email?.value ? `Current: ${contactInfo.support_email.value}` : 'support@yourcompany.com'}
                        className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                              Sales Email
                      </label>
                      <input
                              type="email"
                                  value={contactInfo.sales_email?.value || ''}
                                  onChange={(e) => setContactInfo(prev => ({
                                    ...prev,
                                    sales_email: { ...prev.sales_email, value: e.target.value }
                                  }))}
                                  placeholder={contactInfo.sales_email?.value ? `Current: ${contactInfo.sales_email.value}` : 'sales@yourcompany.com'}
                        className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                          <div>
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                              Press Email
                            </label>
                            <input
                              type="email"
                                  value={contactInfo.press_email?.value || ''}
                                  onChange={(e) => setContactInfo(prev => ({
                                    ...prev,
                                    press_email: { ...prev.press_email, value: e.target.value }
                                  }))}
                                  placeholder={contactInfo.press_email?.value ? `Current: ${contactInfo.press_email.value}` : 'press@yourcompany.com'}
                              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                  </div>
                          <div>
                            <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                              Emergency Contact
                            </label>
                            <input
                              type="tel"
                                  value={contactInfo.emergency_contact?.value || ''}
                                  onChange={(e) => setContactInfo(prev => ({
                                    ...prev,
                                    emergency_contact: { ...prev.emergency_contact, value: e.target.value }
                                  }))}
                                  placeholder={contactInfo.emergency_contact?.value ? `Current: ${contactInfo.emergency_contact.value}` : 'Emergency phone number'}
                              className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                          </div>
                        </div>
                      </div>

                          {/* Username Information */}
                          <div>
                            <h5 className="text-lg font-semibold text-primary dark:text-secondary mb-4">Username Information</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div>
                                <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                                  Company Username
                                </label>
                                <input
                                  type="text"
                                  value={contactInfo.company_username?.value || ''}
                                  onChange={(e) => setContactInfo(prev => ({
                                    ...prev,
                                    company_username: { ...prev.company_username, value: e.target.value }
                                  }))}
                                  placeholder={contactInfo.company_username?.value ? `Current: ${contactInfo.company_username.value}` : '@your_company_username'}
                                  className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                                  Display Name
                                </label>
                                <input
                                  type="text"
                                  value={contactInfo.display_name?.value || ''}
                                  onChange={(e) => setContactInfo(prev => ({
                                    ...prev,
                                    display_name: { ...prev.display_name, value: e.target.value }
                                  }))}
                                  placeholder={contactInfo.display_name?.value ? `Current: ${contactInfo.display_name.value}` : 'Your display name'}
                                  className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                />
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-6 flex gap-3">
                  <button 
                    onClick={handleSave}
                    disabled={isSaving}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                  >
                    {isSaving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                  <button className="bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg transition-colors">
                    Preview Changes
                  </button>
                </div>

                {saveMessage && (
                  <div className={`mt-4 p-3 rounded-lg ${
                    saveMessage.includes('successfully') 
                      ? 'bg-green-100 text-green-800 border border-green-300' 
                      : 'bg-red-100 text-red-800 border border-red-300'
                  }`}>
                    {saveMessage}
                  </div>
                )}
              </div>
            )}

            

   
           

            {activeSection === 'art-gallery' && (
              <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                <h4 className="text-xl font-bold text-primary dark:text-secondary mb-6 flex items-center gap-2">
                  <HiPaintBrush className="text-purple-600" />
                  Art Gallery Service
                </h4>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Gallery Status
                    </label>
                    <select className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white">
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="maintenance">Under Maintenance</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Gallery Description
                    </label>
                    <textarea
                      rows={4}
                      defaultValue="Explore our curated collection of vibrant graphic art and custom designs. Each piece tells a unique story and adds character to your space."
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                        Featured Artworks Count
                      </label>
                      <input
                        type="number"
                        defaultValue="25"
                        className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                        Price Range
                      </label>
                      <input
                        type="text"
                        defaultValue="$50 - $500"
                        className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="mt-6">
                    <button className="bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg transition-colors">
                      Update Art Gallery Service
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'legal' && (
              <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                <h4 className="text-xl font-bold text-primary dark:text-secondary mb-6 flex items-center gap-2">
                  <HiOutlineShieldCheck className="text-green-600" />
                  Legal
                </h4>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Legal Overview</label>
                    <RichTextEditor value={legalOverview} onChange={setLegalOverview} placeholder="General legal overview..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Copyright</label>
                    <RichTextEditor value={legalCopyright} onChange={setLegalCopyright} placeholder="Copyright notice and scope..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Trademark Information</label>
                    <RichTextEditor value={legalTrademark} onChange={setLegalTrademark} placeholder="Trademark usage guidelines..." />
                      </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Data Protection</label>
                    <RichTextEditor value={legalDataProtection} onChange={setLegalDataProtection} placeholder="Data handling and protection..." />
                      </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Limitation of Liability</label>
                    <RichTextEditor value={legalLimitation} onChange={setLegalLimitation} placeholder="Liability limitations..." />
                      </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Indemnification</label>
                    <RichTextEditor value={legalIndemnification} onChange={setLegalIndemnification} placeholder="Indemnification terms..." />
                    </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Dispute Resolution</label>
                    <RichTextEditor value={legalDisputeResolution} onChange={setLegalDisputeResolution} placeholder="Arbitration, venue, process..." />
                  </div>
                  <div className="mt-6">
                    <button onClick={async () => {
                      try {
                        setIsSaving(true);
                        setSaveMessage('');
                        await CompanySettingsService.updateCompanySettings({
                          legal_overview: legalOverview,
                          legal_copyright: legalCopyright,
                          legal_trademark: legalTrademark,
                          legal_data_protection: legalDataProtection,
                          legal_limitation_of_liability: legalLimitation,
                          legal_indemnification: legalIndemnification,
                          legal_dispute_resolution: legalDisputeResolution
                        });
                        await refresh();
                        setSaveMessage('Legal content updated successfully!');
                      } catch (e) {
                        console.error('Error saving legal content:', e);
                        setSaveMessage('Error saving legal content. Please try again.');
                      } finally {
                        setIsSaving(false);
                      }
                    }} className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg transition-colors">
                      Update Legal
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Support Settings */}
            {activeSection === 'help-center' && (
              <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                <h4 className="text-xl font-bold text-primary dark:text-secondary mb-6 flex items-center gap-2">
                  <HiOutlineInformationCircle className="text-blue-600" />
                  Help Center
                </h4>
                
                {helpCenterLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-gray-600 dark:text-gray-400">Loading help center data...</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Introduction Section */}
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                        Help Center Introduction
                        {hasUnsavedChanges && (
                          <span className="ml-2 text-orange-600 text-sm">? Unsaved changes</span>
                        )}
                    </label>
                    <RichTextEditor
                        value={localIntroduction}
                        onChange={handleIntroductionChange}
                        placeholder="Write introduction and general guidance..."
                    />
                  </div>
                
                    <div className="border-t border-gray-200 dark:border-gray-600 pt-6">
                      <div className="flex justify-between items-center mb-4">
                        <h5 className="text-lg font-semibold text-primary dark:text-secondary">Frequently Asked Questions</h5>
                        <div className="text-sm text-primary/70 dark:text-secondary/80">
                          {localFaqs.filter(faq => faq.localContent.trim()).length} / {localFaqs.length} sections completed
                        </div>
                      </div>
                      
                      <div className="space-y-6">
                        {localFaqs.map((faq, index) => (
                          <div 
                            key={faq.id} 
                            className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 cursor-move hover:shadow-md transition-shadow"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', index.toString());
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
                              const toIndex = index;
                              if (fromIndex !== toIndex) {
                                reorderFaqItems(fromIndex, toIndex);
                              }
                            }}
                          >
                            <div className="flex justify-between items-center mb-2">
                              <div className="flex items-center gap-2">
                                <div className="text-gray-400 cursor-move" title="Drag to reorder">
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 16a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
                                  </svg>
                                </div>
                                <label className="block text-sm font-medium text-primary dark:text-secondary">
                                  <div className="flex items-center gap-2">
                                    {editingItems[faq.id] ? (
                                      <input
                                        type="text"
                                        value={faq.localTitle}
                                        onChange={(e) => {
                                          handleFaqTitleChange(faq.id, e.target.value);
                                        }}
                                        className="px-2 py-1 border border-primary/30 dark:border-secondary/30 rounded dark:bg-gray-700 dark:text-white"
                                        onBlur={() => setEditingItems(prev => ({ ...prev, [faq.id]: false }))}
                                        onKeyPress={(e) => {
                                          if (e.key === 'Enter') {
                                            setEditingItems(prev => ({ ...prev, [faq.id]: false }));
                                          }
                                        }}
                                        autoFocus
                                      />
                                    ) : (
                                      <span 
                                        className="cursor-pointer hover:text-blue-600"
                                        onClick={() => setEditingItems(prev => ({ ...prev, [faq.id]: true }))}
                                      >
                                        {faq.localTitle}
                                      </span>
                                    )}
                                    <div className="flex items-center gap-1">
                                      {faq.localContent && faq.localContent.trim() ? (
                                        <span className="text-green-600 text-xs" title="Content added">?</span>
                                      ) : (
                                        <span className="text-orange-500 text-xs" title="No content yet">?</span>
                                      )}
                                      {faq.is_active ? (
                                        <span className="text-green-600 text-xs" title="Active">?</span>
                                      ) : (
                                        <span className="text-gray-400 text-xs" title="Inactive">?</span>
                                      )}
                                    </div>
                                  </div>
                                </label>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => setEditingItems(prev => ({ ...prev, [faq.id]: !prev[faq.id] }))}
                                  className="text-blue-600 hover:text-blue-800 text-sm"
                                >
                                  {editingItems[faq.id] ? 'Save' : 'Edit Title'}
                                </button>
                                <button
                                  onClick={async () => {
                                    await updateFaqItem(faq.id, { is_active: !faq.is_active });
                                  }}
                                  disabled={savingItems[faq.id]}
                                  className={`text-sm disabled:opacity-50 ${
                                    faq.is_active 
                                      ? 'text-orange-600 hover:text-orange-800' 
                                      : 'text-green-600 hover:text-green-800'
                                  }`}
                                >
                                  {faq.is_active ? 'Deactivate' : 'Activate'}
                                </button>
                                <button
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: "Delete FAQ item",
                                      message: "Are you sure you want to delete this FAQ item?",
                                      warning: "This action cannot be undone.",
                                      confirmLabel: "Delete FAQ",
                                      variant: "danger",
                                    });
                                    if (ok) {
                                      await deleteFaqItem(faq.id);
                                    }
                                  }}
                                  disabled={savingItems[faq.id]}
                                  className="text-red-600 hover:text-red-800 text-sm disabled:opacity-50"
                                >
                                  {savingItems[faq.id] ? 'Deleting...' : 'Delete'}
                                </button>
                              </div>
                            </div>
                            <RichTextEditor
                              value={faq.localContent}
                              onChange={(content) => {
                                handleFaqContentChange(faq.id, content);
                              }}
                              placeholder={`Explain ${faq.localTitle.toLowerCase()}...`}
                            />
                          </div>
                        ))}
                        
                        {/* Add New FAQ Button */}
                        <div className="border-2 border-dashed border-primary/30 dark:border-secondary/30 rounded-lg p-4">
                          <button
                            onClick={async () => {
                              const newTitle = prompt('Enter FAQ title:');
                              if (newTitle && newTitle.trim()) {
                                await createFaqItem({
                                  section_type: 'faq',
                                  title: newTitle.trim(),
                                  content: '',
                                  sort_order: helpCenterData.faqs.length + 1
                                });
                              }
                            }}
                            disabled={helpCenterLoading}
                            className="w-full py-3 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 border-0 bg-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {helpCenterLoading ? '? Creating...' : '+ Add New FAQ Item'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Preview Section */}
                    <div className="border-t border-gray-200 dark:border-gray-600 pt-6">
                      <h5 className="text-lg font-semibold text-primary dark:text-secondary mb-4">Preview</h5>
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 max-h-96 overflow-y-auto">
                        <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">How your Help Center will appear to customers:</div>
                        <div className="space-y-3">
                          {localIntroduction && (
                            <div className="border border-gray-200 dark:border-gray-600 rounded p-3">
                              <div className="font-medium text-primary dark:text-secondary text-sm mb-1">Introduction</div>
                              <div className="text-xs text-gray-600 dark:text-gray-300">
                                <div dangerouslySetInnerHTML={{ __html: localIntroduction.substring(0, 100) + (localIntroduction.length > 100 ? '...' : '') }} />
                              </div>
                            </div>
                          )}
                          {localFaqs.map((faq) => (
                            <div key={faq.id} className="border border-gray-200 dark:border-gray-600 rounded p-3">
                              <div className="font-medium text-primary dark:text-secondary text-sm mb-1">{faq.localTitle}</div>
                              <div className="text-xs text-gray-600 dark:text-gray-300">
                                {faq.localContent ? (
                                  <div dangerouslySetInnerHTML={{ __html: faq.localContent.substring(0, 100) + (faq.localContent.length > 100 ? '...' : '') }} />
                                ) : (
                                  <span className="italic text-gray-400">No content yet</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button 
                        onClick={updateAllHelpCenterData}
                        disabled={isSaving || !hasUnsavedChanges}
                        className={`py-2 px-6 rounded-lg transition-colors flex items-center gap-2 ${
                          hasUnsavedChanges 
                            ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                            : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                        }`}
                      >
                        {isSaving ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Updating...
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            Update Help Center
                          </>
                        )}
                      </button>
                      
                      <button 
                        onClick={async () => {
                          try {
                            setSaveMessage('?? Refreshing Help Center data...');
                            await loadHelpCenterData();
                      } catch (e) {
                            console.error('Error refreshing data:', e);
                            setSaveMessage('? Error refreshing data.');
                          }
                        }}
                        disabled={helpCenterLoading || isSaving}
                        className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                      >
                        {helpCenterLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Refreshing...
                          </>
                        ) : (
                          '?? Refresh Data'
                        )}
                      </button>
                      
                      <button 
                        onClick={async () => {
                          const ok = await confirm({
                            title: "Reset FAQ to defaults",
                            message: "This will reset all FAQ content to default values.",
                            warning: "All custom FAQ content will be permanently removed.",
                            confirmLabel: "Reset to defaults",
                            variant: "warning",
                          });
                          if (!ok) return;
                            try {
                              setSaveMessage('?? Resetting to defaults...');
                              // Delete all existing FAQs
                              for (const faq of helpCenterData.faqs) {
                                await HelpCenterService.deleteItem(faq.id);
                              }
                              if (helpCenterData.introduction) {
                                await HelpCenterService.deleteItem(helpCenterData.introduction.id);
                              }
                              
                              // Reload to get default data
                              await loadHelpCenterData();
                              setSaveMessage('? Reset to defaults completed!');
                            } catch (e) {
                              console.error('Error resetting to defaults:', e);
                              setSaveMessage('? Error resetting to defaults.');
                            }
                        }}
                        disabled={helpCenterLoading || isSaving}
                        className="bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white py-2 px-4 rounded-lg transition-colors"
                      >
                        ?? Reset to Defaults
                    </button>
                  </div>
                  </div>
                )}
              </div>
            )}

            {activeSection === 'custom-section' && (
              <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                <h4 className="text-xl font-bold text-primary dark:text-secondary mb-6 flex items-center gap-2">
                  <HiOutlineCog6Tooth className="text-teal-600" />
                  Custom Settings
                </h4>
                <div className="space-y-6">
                  {(() => {
                    const Comp = getCustomSettingsComponent();
                    if (!Comp) {
                      return (
                        <div className="text-gray-600 dark:text-gray-300">
                          No custom component registered. Register one with <code>setCustomSettingsComponent(Component)</code> at app startup.
                        </div>
                      );
                    }
                    return <Comp />;
                  })()}
                </div>
              </div>
            )}

            {activeSection === 'terms-of-service' && (
              <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                <h4 className="text-xl font-bold text-primary dark:text-secondary mb-6 flex items-center gap-2">
                  <HiOutlineDocumentText className="text-orange-600" />
                  Terms of Service
                </h4>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Terms of Service Content (Overview)
                    </label>
                    <RichTextEditor
                      value={tosContent}
                      onChange={setTosContent}
                      placeholder="Overview of your Terms of Service..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Acceptance of Terms</label>
                    <RichTextEditor value={acceptanceOfTerms} onChange={setAcceptanceOfTerms} placeholder="Define acceptance criteria..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Use License</label>
                    <RichTextEditor value={useLicense} onChange={setUseLicense} placeholder="Describe permitted usage..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">User Accounts</label>
                    <RichTextEditor value={userAccounts} onChange={setUserAccounts} placeholder="Account creation, security, responsibilities..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Prohibited Uses</label>
                    <RichTextEditor value={prohibitedUses} onChange={setProhibitedUses} placeholder="List prohibited actions..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Content Policy</label>
                    <RichTextEditor value={contentPolicy} onChange={setContentPolicy} placeholder="User content guidelines..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Privacy Policy (Summary)</label>
                    <RichTextEditor value={privacyPolicySection} onChange={setPrivacyPolicySection} placeholder="Reference key privacy points..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Payment Terms</label>
                    <RichTextEditor value={paymentTerms} onChange={setPaymentTerms} placeholder="Payments, taxes, billing cycles..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Refund Policy</label>
                    <RichTextEditor value={refundPolicy} onChange={setRefundPolicy} placeholder="Eligibility, timelines, process..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Disclaimer</label>
                    <RichTextEditor value={disclaimer} onChange={setDisclaimer} placeholder="Warranty, liability limitations..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Governing Law</label>
                    <RichTextEditor value={governingLaw} onChange={setGoverningLaw} placeholder="Jurisdiction and venue..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">Changes to Terms</label>
                    <RichTextEditor value={changesToTerms} onChange={setChangesToTerms} placeholder="How changes are communicated..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Service Agreement
                    </label>
                    <RichTextEditor
                      value={serviceAgreement}
                      onChange={setServiceAgreement}
                      placeholder="Describe your service agreement..."
                    />
                  </div>
                  <div className="mt-6">
                    <button className="bg-orange-600 hover:bg-orange-700 text-white py-2 px-4 rounded-lg transition-colors" onClick={async () => {
                      try {
                        setIsSaving(true);
                        setSaveMessage('');
                        await CompanySettingsService.updateCompanySettings({
                          terms_of_service: tosContent,
                          terms_acceptance_of_terms: acceptanceOfTerms,
                          terms_use_license: useLicense,
                          terms_user_accounts: userAccounts,
                          terms_prohibited_uses: prohibitedUses,
                          terms_content_policy: contentPolicy,
                          terms_privacy_policy_section: privacyPolicySection,
                          terms_payment_terms: paymentTerms,
                          terms_refund_policy: refundPolicy,
                          terms_disclaimer: disclaimer,
                          terms_governing_law: governingLaw,
                          terms_changes_to_terms: changesToTerms,
                          service_agreement: serviceAgreement
                        });
                        await refresh();
                        setSaveMessage('Terms of Service updated successfully!');
                      } catch (e) {
                        console.error('Error updating Terms of Service:', e);
                        setSaveMessage('Error updating Terms of Service.');
                      } finally {
                        setIsSaving(false);
                      }
                    }}>
                      Update Terms of Service
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Default view when no specific section is selected */}
            {!['about-us', 'our-services', 'privacy-policy', 'contact-us', 'custom-shoes', 'art-gallery', 'exclusive-items', 'custom-orders', 'help-center', 'terms-of-service', 'legal', 'faq'].includes(activeSection) && (
              <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                <h4 className="text-xl font-bold text-primary dark:text-secondary mb-6 flex items-center gap-2">
                  <HiOutlineCog6Tooth className="text-gray-600" />
                  Settings Overview
                </h4>
                <div className="text-center py-12">
                  <HiOutlineCog6Tooth className="text-6xl text-gray-400 mx-auto mb-4" />
                  <h5 className="text-lg font-medium text-gray-600 dark:text-gray-400 mb-2">
                    Select a Settings Category
                  </h5>
                  <p className="text-gray-500 dark:text-gray-500">
                    Choose from the navigation menu to configure your company settings, services, and support information.
                  </p>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
    {confirmDialog}
    </>
  );
};

export default Settings; 