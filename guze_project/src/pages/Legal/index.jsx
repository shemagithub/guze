import { useEffect, useState } from 'react';
import { FaChevronDown, FaChevronUp, FaGavel, FaShieldAlt, FaCopyright, FaExclamationTriangle } from 'react-icons/fa';
import LoadingScreen from '~components/LoadingScreen';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const Legal = () => {
  const [expandedSections, setExpandedSections] = useState({});
  const [company, setCompany] = useState({ name: 'GUZE', logo_url: '' });
  const [sections, setSections] = useState({});
  const [contactInfo, setContactInfo] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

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

  const loadLegalData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch both terms and contact info in parallel
      const [termsResponse, contactResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/company-settings/public/terms`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        }),
        fetch(`${API_BASE_URL}/contactinfo/public`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        })
      ]);

      if (!termsResponse.ok) {
        throw new Error(`Terms API error! status: ${termsResponse.status}`);
      }

      if (!contactResponse.ok) {
        throw new Error(`Contact API error! status: ${contactResponse.status}`);
      }

      const [termsData, contactData] = await Promise.all([
        termsResponse.json(),
        contactResponse.json()
      ]);
      
      if (termsData?.success && termsData?.data) {
        setCompany(termsData.data.company || { name: 'GUZE', logo_url: '' });
        setSections(termsData.data.sections || {});
      } else {
        throw new Error(termsData?.message || 'Failed to load legal data');
      }

      if (contactData?.success && contactData?.data) {
        // Transform contact data into a more usable format
        const contactMap = {};
        contactData.data.forEach(contact => {
          contactMap[contact.contact_type] = {
            value: contact.contact_value,
            display_name: contact.display_name,
            is_primary: contact.is_primary
          };
        });
        setContactInfo(contactMap);
      } else {
        // Don't throw error for contact info, just use fallback
        setContactInfo({});
      }

      setRetryCount(0); // Reset retry count on success
    } catch (err) {
      setError(err.message);
      // Set fallback data
      setCompany({ name: 'GUZE', logo_url: '' });
      setSections({});
      setContactInfo({});
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    loadLegalData();
  };

  useEffect(() => {
    loadLegalData();
  }, []);

  const legalData = [
    {
      id: 'copyright',
      title: 'Copyright Notice',
      icon: <FaCopyright className="text-[#FFA500] text-xl" />,
      content: sections.legal_copyright || `All content, including but not limited to text, graphics, logos, images, audio clips, video, and software, is the property of ${company.name} or its content suppliers and is protected by international copyright laws.\n\nYou may not reproduce, distribute, modify, or create derivative works from any content without our express written permission.`
    },
    {
      id: 'trademark',
      title: 'Trademark Information',
      icon: <FaGavel className="text-[#FFA500] text-xl" />,
      content: sections.legal_trademark || `The ${company.name} name, logo, and all related names, logos, product and service names, designs, and slogans are trademarks of ${company.name} or its affiliates or licensors.\n\nYou may not use such marks without our prior written permission. All other names, logos, product and service names, designs, and slogans on this website are the trademarks of their respective owners.`
    },
    {
      id: 'privacy',
      title: 'Privacy Policy',
      icon: <FaShieldAlt className="text-[#FFA500] text-xl" />,
      content: sections.privacy_policy || `We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website.\n\nInformation We Collect:\n• Personal information you provide (name, email, phone)\n• Information about your use of our services\n• Device and browser information\n• Cookies and similar tracking technologies\n\nHow We Use Your Information:\n• To provide and maintain our service\n• To notify you about changes to our service\n• To provide customer support\n• To gather analysis or valuable information\n• To monitor the usage of our service\n• To detect, prevent and address technical issues`
    },
    {
      id: 'data-protection',
      title: 'Data Protection',
      icon: <FaShieldAlt className="text-[#FFA500] text-xl" />,
      content: sections.legal_data_protection || `We implement appropriate technical and organizational security measures to protect your personal data against unauthorized access, alteration, disclosure, or destruction.\n\nYour Rights:\n• Right to access your personal data\n• Right to rectification of inaccurate data\n• Right to erasure ("right to be forgotten")\n• Right to restrict processing\n• Right to data portability\n• Right to object to processing\n\nIf you have any questions about our data protection practices, please contact us at privacy@${company.name.toLowerCase()}.com.`
    },
    {
      id: 'liability',
      title: 'Limitation of Liability',
      icon: <FaGavel className="text-[#FFA500] text-xl" />,
      content: sections.legal_limitation_of_liability || `In no event shall ${company.name}, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential, or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your use of the service.\n\nOur total liability to you for all damages shall not exceed the amount you paid us for the service in the twelve (12) months preceding the claim.`
    },
    {
      id: 'indemnification',
      title: 'Indemnification',
      icon: <FaGavel className="text-[#FFA500] text-xl" />,
      content: sections.legal_indemnification || `You agree to defend, indemnify, and hold harmless ${company.name} and its licensee and licensors, and their employees, contractors, agents, officers and directors, from and against any and all claims, damages, obligations, losses, liabilities, costs or debt, and expenses (including but not limited to attorney's fees).\n\nThis indemnification obligation will survive the termination of these Terms and your use of the service.`
    },
    {
      id: 'dispute-resolution',
      title: 'Dispute Resolution',
      icon: <FaGavel className="text-[#FFA500] text-xl" />,
      content: sections.legal_dispute_resolution || `Any disputes arising out of or relating to these Terms or the service shall be resolved through binding arbitration rather than in court, except that you may assert claims in small claims court if your claims qualify.\n\nThe arbitration will be conducted by a neutral arbitrator in accordance with the rules of the American Arbitration Association. The arbitrator's decision will be final and binding.`
    },
    {
      id: 'governing-law',
      title: 'Governing Law',
      icon: <FaGavel className="text-[#FFA500] text-xl" />,
      content: sections.governing_law || `These Terms shall be interpreted and governed by the laws of the State of [Your State], without regard to its conflict of law provisions.\n\nOur failure to enforce any right or provision of these Terms will not be considered a waiver of those rights.`
    }
  ];

  // Loading state
  if (loading) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
        <div className="max-w-7xl mx-auto">
          <LoadingScreen text="Loading legal information..." />
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <FaExclamationTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Legal Information</h2>
              <p className="text-gray-600 mb-2">{error}</p>
              {retryCount > 0 && (
                <p className="text-gray-500 text-sm mb-4">Retry attempt: {retryCount}</p>
              )}
              <div className="space-x-4">
                <button 
                  onClick={handleRetry}
                  disabled={loading}
                  className="bg-[#FFA500] hover:bg-[#FF8C00] disabled:bg-gray-400 text-white px-6 py-2 rounded-lg transition-colors flex items-center gap-2 mx-auto"
                >
                  {loading ? (
                    <>
                      <BlueSmokeLoader size={24} text="" />
                      Retrying...
                    </>
                  ) : (
                    'Try Again'
                  )}
                </button>
                <button 
                  onClick={() => window.location.reload()}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg transition-colors"
                >
                  Reload Page
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{company.name} - Legal Information</h1>
          <p className="text-xl text-gray-600 mb-2">Important legal information about our services</p>
          <p className="text-gray-500">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        {/* Introduction */}
        <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Legal Overview</h2>
          <div className="text-gray-600 leading-relaxed prose max-w-none">
            {sections.legal_overview ? (
              <div dangerouslySetInnerHTML={{ __html: sections.legal_overview }} />
            ) : (
              <p>This page contains important legal information about {company.name}'s services, including our policies regarding copyright, trademarks, privacy, data protection, and other legal matters. We encourage you to read through these sections to understand your rights and our obligations.</p>
            )}
          </div>
         
        </div>

        {/* Legal Sections */}
        <div className="space-y-4">
          {legalData.map((section) => (
            <div key={section.id} className="bg-white rounded-xl shadow-sm border border-gray-200">
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full px-8 py-6 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  {section.icon}
                  <h3 className="text-xl font-semibold text-gray-900">{section.title}</h3>
                </div>
                {expandedSections[section.id] ? (
                  <FaChevronUp className="text-gray-500" />
                ) : (
                  <FaChevronDown className="text-gray-500" />
                )}
              </button>
              
              {expandedSections[section.id] && (
                <div className="px-8 pb-6">
                  <div className="border-t border-gray-200 pt-6">
                    <div className="text-gray-600 leading-relaxed prose max-w-none">
                      {section.content ? (
                        <div dangerouslySetInnerHTML={{ __html: section.content }} />
                      ) : (
                        <div className="text-gray-500 italic">
                          <p>Content for this section is not available at the moment.</p>
                          <p className="mt-2">Please contact our legal team for more information.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contact Information */}
        <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 mt-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Legal Contact</h2>
          <p className="text-gray-600 leading-relaxed mb-4">
            For legal inquiries, copyright claims, or other legal matters, please contact our legal team:
          </p>
          <div className="space-y-2">
            {/* Main Contact Email */}
            {contactInfo.email && (
              <p className="text-gray-700">
                <strong>Main Contact:</strong> {contactInfo.email.value}
              </p>
            )}
            
            {/* Support Email */}
            {contactInfo.support_email && (
              <p className="text-gray-700">
                <strong>Support:</strong> {contactInfo.support_email.value}
              </p>
            )}
            
            {/* Sales Email */}
            {contactInfo.sales_email && (
              <p className="text-gray-700">
                <strong>Sales:</strong> {contactInfo.sales_email.value}
              </p>
            )}
            
            {/* Press Email */}
            {contactInfo.press_email && (
              <p className="text-gray-700">
                <strong>Press:</strong> {contactInfo.press_email.value}
              </p>
            )}
            
            {/* Business Address */}
            {contactInfo.address && (
              <p className="text-gray-700">
                <strong>Address:</strong> {contactInfo.address.value}
              </p>
            )}
            
            {/* Phone Number */}
            {contactInfo.phone && (
              <p className="text-gray-700">
                <strong>Phone:</strong> {contactInfo.phone.value}
              </p>
            )}
            
            {/* Emergency Contact */}
            {contactInfo.emergency_contact && (
              <p className="text-gray-700">
                <strong>Emergency:</strong> {contactInfo.emergency_contact.value}
              </p>
            )}
            
            {/* Business Hours */}
            {contactInfo.business_hours && (
              <p className="text-gray-700">
                <strong>Business Hours:</strong> {contactInfo.business_hours.value}
              </p>
            )}
            
            {/* Website */}
            {contactInfo.website && (
              <p className="text-gray-700">
                <strong>Website:</strong> 
                <a 
                  href={contactInfo.website.value} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 ml-1"
                >
                  {contactInfo.website.value}
                </a>
              </p>
            )}
            
            {/* Fallback contact info if no data is available */}
            {Object.keys(contactInfo).length === 0 && (
              <div className="space-y-2">
                <p className="text-gray-700">
                  <strong>Legal Department:</strong> legal@{company.name.toLowerCase()}.com
                </p>
                <p className="text-gray-700">
                  <strong>Copyright Claims:</strong> copyright@{company.name.toLowerCase()}.com
                </p>
                <p className="text-gray-700">
                  <strong>Privacy Officer:</strong> privacy@{company.name.toLowerCase()}.com
                </p>
                <p className="text-gray-700">
                  <strong>Address:</strong> 123 Business Street, City, State 12345
                </p>
                <p className="text-gray-700">
                  <strong>Phone:</strong> +1 (234) 567-890
                </p>
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-yellow-800 text-sm">
                    <strong>Note:</strong> Contact information is being loaded from our database. 
                    If you don't see the information above, please refresh the page or contact our support team.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>


        {/* Footer Note */}
        <div className="text-center mt-8">
          <p className="text-gray-500 text-sm">
            This legal information is provided for informational purposes only and does not constitute legal advice. 
            Please consult with a qualified attorney for specific legal questions.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Legal;