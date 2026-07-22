import React, { useState, useEffect } from 'react';
import { HiOutlineQuestionMarkCircle, HiOutlineChevronDown, HiOutlineChevronRight } from 'react-icons/hi2';
import LoadingScreen from '~components/LoadingScreen';
import Seo from '~components/SEO/Seo';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const HelpCenter = () => {
  const [helpCenterData, setHelpCenterData] = useState({
    introduction: null,
    faqs: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedItems, setExpandedItems] = useState({});

  useEffect(() => {
    loadHelpCenterData();
  }, []);

  const loadHelpCenterData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/help-center/public`);
      const data = await response.json();
      
      if (data.success) {
        setHelpCenterData(data.data);
      } else {
        throw new Error(data.message || 'Failed to load help center data');
      }
    } catch (err) {
      console.error('Error loading help center data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpanded = (itemId) => {
    setExpandedItems(prev => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  if (loading) {
    return <LoadingScreen fullScreen text="Loading help center..." bgClassName="bg-gray-50 dark:bg-gray-900" />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <HiOutlineQuestionMarkCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Error Loading Help Center</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button 
            onClick={loadHelpCenterData}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Seo
        title="Help Center"
        description="Find answers to frequently asked questions about GUZE Kustomz custom design services, orders, payments, and delivery in Rwanda."
        path="/help"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Help Center' },
        ]}
      />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
        <div className="bg-white dark:bg-gray-800 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <HiOutlineQuestionMarkCircle className="w-16 h-16 text-blue-600 mx-auto mb-4" />
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
                Help Center
              </h1>
              {helpCenterData.introduction && (
                <div 
                  className="text-lg text-gray-600 dark:text-gray-300 max-w-3xl mx-auto"
                  dangerouslySetInnerHTML={{ __html: helpCenterData.introduction.content }}
                />
              )}
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="space-y-4">
            {helpCenterData.faqs.map((faq) => (
              <div 
                key={faq.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
              >
                <button
                  onClick={() => toggleExpanded(faq.id)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white pr-4">
                    {faq.title}
                  </h3>
                  {expandedItems[faq.id] ? (
                    <HiOutlineChevronDown className="w-5 h-5 text-gray-500 flex-shrink-0" />
                  ) : (
                    <HiOutlineChevronRight className="w-5 h-5 text-gray-500 flex-shrink-0" />
                  )}
                </button>
                
                {expandedItems[faq.id] && (
                  <div className="px-6 pb-4 border-t border-gray-200 dark:border-gray-700">
                    <div 
                      className="pt-4 text-gray-600 dark:text-gray-300 prose prose-sm max-w-none dark:prose-invert"
                      dangerouslySetInnerHTML={{ __html: faq.content || '<p class="text-gray-400 italic">No content available yet.</p>' }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {helpCenterData.faqs.length === 0 && (
            <div className="text-center py-12">
              <HiOutlineQuestionMarkCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">No FAQs Available</h3>
              <p className="text-gray-600 dark:text-gray-400">
                We're working on adding helpful content. Please check back soon!
              </p>
            </div>
          )}
        </div>

        {/* Contact Section */}
        <div className="bg-blue-600 dark:bg-blue-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-white mb-4">
                Still Need Help?
              </h2>
              <p className="text-blue-100 mb-8 max-w-2xl mx-auto">
                Can't find what you're looking for? Our support team is here to help you with any questions or concerns.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="mailto:support@guze.com"
                  className="bg-white text-blue-600 px-6 py-3 rounded-lg font-medium hover:bg-gray-100 transition-colors"
                >
                  Email Support
                </a>
                <a
                  href="tel:+15551234567"
                  className="bg-blue-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-800 transition-colors"
                >
                  Call Us
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default HelpCenter;