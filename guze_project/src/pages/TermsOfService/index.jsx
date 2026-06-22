import { useEffect, useState } from 'react';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const TermsOfService = () => {
  const [expandedSections, setExpandedSections] = useState({});
  const [company, setCompany] = useState({ name: 'Guze', logo_url: '' });
  const [sections, setSections] = useState({});
  const [loading, setLoading] = useState(true);

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const toAbsoluteMediaUrl = (input) => {
    if (!input) return undefined;
    const url = String(input).trim();
    if (!url) return undefined;
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    if (url.startsWith('/')) return `${BACKEND_ORIGIN}${url}`;
    if (url.startsWith('logoImage/') || url.startsWith('profileImage/') || url.startsWith('memberImage/')) {
      return `${BACKEND_ORIGIN}/${url}`;
    }
    return url;
  };

  useEffect(() => {
    const loadTerms = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/company-settings/public/terms`);
        const data = await res.json();
        if (data?.success && data?.data) {
          setCompany(data.data.company || {});
          setSections(data.data.sections || {});
        }
      } catch (e) {
        console.error('Failed to load terms:', e);
      } finally {
        setLoading(false);
      }
    };
    loadTerms();
  }, []);

  const termsData = [
  
    {
      id: 'acceptance',
      title: '1. Acceptance of Terms',
      content: sections.acceptance_of_terms || `By accessing and using ${company.name}'s services, you accept and agree to be bound by the terms and provisions of this agreement.`
    },
    {
      id: 'use-license',
      title: '2. Use License',
      content: sections.use_license || `Permission is granted to temporarily download one copy of the materials on ${company.name}'s website for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:\n\n• Modify or copy the materials\n• Use the materials for any commercial purpose or for any public display\n• Attempt to reverse engineer any software contained on the website\n• Remove any copyright or other proprietary notations from the materials`
    },
    {
      id: 'user-accounts',
      title: '3. User Accounts',
      content: sections.user_accounts || `When you create an account with us, you must provide information that is accurate, complete, and current at all times. You are responsible for safeguarding the password and for all activities that occur under your account.`
    },
    {
      id: 'prohibited-uses',
      title: '4. Prohibited Uses',
      content: sections.prohibited_uses || `You may not use our service:\n\n• For any unlawful purpose or to solicit others to perform unlawful acts\n• To violate any international, federal, provincial, or state regulations, rules, laws, or local ordinances\n• To infringe upon or violate our intellectual property rights or the intellectual property rights of others\n• To harass, abuse, insult, harm, defame, slander, disparage, intimidate, or discriminate\n• To submit false or misleading information\n• To upload or transmit viruses or any other type of malicious code`
    },
    {
      id: 'content-policy',
      title: '5. Content Policy',
      content: sections.content_policy || `Our service allows you to post, link, store, share and otherwise make available certain information, text, graphics, videos, or other material. You are responsible for the content that you post to the service, including its legality, reliability, and appropriateness.`
    },
    {
      id: 'privacy-policy',
      title: '6. Privacy Policy',
      content: sections.privacy_policy || `Your privacy is important to us. Our Privacy Policy explains how we collect, use, and protect your information when you use our service.`
    },
    {
      id: 'payment-terms',
      title: '7. Payment Terms',
      content: sections.payment_terms || `All payments are processed securely through our payment partners. By making a purchase, you agree to pay all charges incurred by your account, including applicable taxes and fees.`
    },
    {
      id: 'refund-policy',
      title: '8. Refund Policy',
      content: sections.refund_policy || `We offer a 30-day return policy for most items. To complete your return, we require a receipt or proof of purchase.`
    },
    {
      id: 'disclaimer',
      title: '9. Disclaimer',
      content: sections.disclaimer || `The information on this website is provided on an "as is" basis. To the fullest extent permitted by law, ${company.name} excludes all liability for damages arising out of or in connection with your use of this website.`
    },
    {
      id: 'governing-law',
      title: '10. Governing Law',
      content: sections.governing_law || `These terms and conditions are governed by and construed in accordance with the laws of the jurisdiction in which ${company.name} operates.`
    },
    {
      id: 'changes',
      title: '11. Changes to Terms',
      content: sections.changes_to_terms || `We reserve the right, at our sole discretion, to modify or replace these Terms of Service at any time.`
    },
    {
      id: 'service-agreement',
      title: '12. Service Agreement',
      content: sections.service_agreement || `By purchasing our services or products, you agree to the terms outlined in our Service Agreement.`
    }
  ];

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
      {/* Header */}
        <div className="text-center mb-12">
          {company.logo_url && (
            <img
              src={toAbsoluteMediaUrl(company.logo_url)}
              alt={company.name}
              className="h-16 w-auto mx-auto mb-4 object-contain"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{company.name} - Terms of Service</h1>
          <p className="text-xl text-gray-600 mb-2">Last updated: {new Date().toLocaleDateString()}</p>
          <p className="text-gray-500">Please read these terms carefully before using our service.</p>
        </div>

        {/* Introduction */}
        <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Introduction</h2>
          <div className="text-gray-600 leading-relaxed prose max-w-none" dangerouslySetInnerHTML={{ __html: sections.overview || `Welcome to ${company.name}. These Terms of Service (\"Terms\") govern your use of our website and services. By accessing or using our service, you agree to be bound by these Terms.` }} />
        </div>

        {/* Terms Sections */}
        <div className="space-y-4">
          {termsData.map((section) => (
            <div key={section.id} className="bg-white rounded-xl shadow-sm border border-gray-200">
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full px-8 py-6 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <h3 className="text-xl font-semibold text-gray-900">{section.title}</h3>
                {expandedSections[section.id] ? (
                  <FaChevronUp className="text-gray-500" />
                ) : (
                  <FaChevronDown className="text-gray-500" />
                )}
              </button>
              {expandedSections[section.id] && (
                <div className="px-8 pb-6">
                  <div className="border-t border-gray-200 pt-6">
                    <div className="text-gray-600 leading-relaxed prose max-w-none" dangerouslySetInnerHTML={{ __html: section.content }} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

       
      </div>
    </div>
  );
};

export default TermsOfService;
