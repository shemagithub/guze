import { useState } from 'react';
import { FaChevronDown, FaChevronUp, FaSearch, FaQuestionCircle } from 'react-icons/fa';
import Seo from '~components/SEO/Seo';
import Breadcrumbs from '~components/SEO/Breadcrumbs';
import { buildFaqSchema } from '~config/seo';

const FAQ = () => {
  const [expandedItems, setExpandedItems] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const toggleItem = (itemId) => {
    setExpandedItems(prev => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  const faqData = [
    {
      id: 'account-1',
      category: 'account',
      question: 'How do I create an account?',
      answer: 'Creating an account is easy! Click on the "Register" button on our login page, fill in your details including your name, email address, phone number, and create a secure password. You\'ll receive a verification email to confirm your account.'
    },
    {
      id: 'account-2',
      category: 'account',
      question: 'I forgot my password. How can I reset it?',
      answer: 'No worries! Click "I forgot my password" on the login page, enter your email address, and we\'ll send you a verification code. Enter the code and create a new password. The verification code expires in 10 minutes for security.'
    },
    {
      id: 'account-3',
      category: 'account',
      question: 'Can I change my email address?',
      answer: 'Yes, you can change your email address from your profile settings. You\'ll need to verify the new email address before the change takes effect.'
    },
    {
      id: 'orders-1',
      category: 'orders',
      question: 'How do I place an order?',
      answer: 'Browse our products, add items to your cart, and proceed to checkout. You\'ll need to provide shipping information and payment details. Once confirmed, you\'ll receive an order confirmation email.'
    },
    {
      id: 'orders-2',
      category: 'orders',
      question: 'Can I modify or cancel my order?',
      answer: 'You can modify or cancel your order within 24 hours of placing it. After that, the order may already be processed. Contact our support team for assistance with order modifications.'
    },
    {
      id: 'orders-3',
      category: 'orders',
      question: 'How do I track my order?',
      answer: 'Log into your account and go to your order history. You\'ll see the status of each order and tracking information once your order ships. You\'ll also receive email updates about your order status.'
    },
    {
      id: 'shipping-1',
      category: 'shipping',
      question: 'What shipping options do you offer?',
      answer: 'We offer standard shipping (5-7 business days) and express shipping (2-3 business days) to most locations. Shipping costs vary based on the option you choose and your location.'
    },
    {
      id: 'shipping-2',
      category: 'shipping',
      question: 'Do you ship internationally?',
      answer: 'Yes, we ship to most countries worldwide. International shipping times vary by location, typically 7-14 business days. Additional customs fees may apply depending on your country\'s regulations.'
    },
    {
      id: 'shipping-3',
      category: 'shipping',
      question: 'How much does shipping cost?',
      answer: 'Shipping costs depend on your location and the shipping method you choose. We offer free shipping on orders over $50 for domestic orders. International shipping rates are calculated at checkout.'
    },
    {
      id: 'returns-1',
      category: 'returns',
      question: 'What is your return policy?',
      answer: 'We offer a 30-day return policy for most items. Items must be in original condition with tags attached. Some items like personalized or custom products may not be eligible for returns.'
    },
    {
      id: 'returns-2',
      category: 'returns',
      question: 'How do I return an item?',
      answer: 'Contact our support team to initiate a return. We\'ll provide you with a return label and instructions. Once we receive the item, we\'ll process your refund within 5-7 business days.'
    },
    {
      id: 'returns-3',
      category: 'returns',
      question: 'How long does it take to process a refund?',
      answer: 'Once we receive your returned item, we\'ll process your refund within 5-7 business days. The refund will be credited to your original payment method. It may take additional time for your bank to process the refund.'
    },
    {
      id: 'payment-1',
      category: 'payment',
      question: 'What payment methods do you accept?',
      answer: 'We accept all major credit cards (Visa, MasterCard, American Express), PayPal, and other secure payment methods. All payments are processed securely through our payment partners.'
    },
    {
      id: 'payment-2',
      category: 'payment',
      question: 'Is my payment information secure?',
      answer: 'Yes, we use industry-standard encryption and security measures to protect your payment information. We never store your full credit card details on our servers.'
    },
    {
      id: 'general-1',
      category: 'general',
      question: 'What is Guze?',
      answer: 'GUZE Kustomz is a creative brand in Kigali, Rwanda offering custom shoes, fashion design, art supplies, gallery artwork, and bespoke creative services.'
    },
    {
      id: 'general-2',
      category: 'general',
      question: 'How can I contact customer support?',
      answer: 'Contact GUZE Kustomz via WhatsApp at +250 781 532 922, email support@guzekustomz.com, or our contact form. Mon–Fri 9:30 AM – 7:30 PM, Sat 10:00 AM – 6:00 PM.'
    },
    {
      id: 'general-3',
      category: 'general',
      question: 'Do you have a mobile app?',
      answer: 'Currently, we don\'t have a mobile app, but our website is fully responsive and optimized for mobile devices. You can access all features through your mobile browser.'
    }
  ];

  const categories = [
    { id: 'all', name: 'All Questions' },
    { id: 'account', name: 'Account' },
    { id: 'orders', name: 'Orders' },
    { id: 'shipping', name: 'Shipping' },
    { id: 'returns', name: 'Returns' },
    { id: 'payment', name: 'Payment' },
    { id: 'general', name: 'General' }
  ];

  const filteredFAQs = faqData.filter(faq => {
    const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
    const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <>
    <Seo
      title="FAQ"
      description="Frequently asked questions about GUZE Kustomz — custom orders, payments, delivery in Kigali and Rwanda, returns, and account help."
      path="/faq"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'FAQ' },
      ]}
      jsonLd={[buildFaqSchema(faqData)]}
    />
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
      <Breadcrumbs
        items={[{ name: 'Home', path: '/' }, { name: 'FAQ' }]}
        className="mb-6"
      />
      {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Frequently Asked Questions</h1>
          <p className="text-xl text-gray-600 mb-8">Find quick answers to common questions about our services</p>
          
          {/* Search Bar */}
          <div className="max-w-2xl mx-auto relative mb-8">
            <input
              type="text"
              placeholder="Search FAQs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-6 py-4 pl-12 text-lg rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#FFA500] bg-white"
            />
            <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl" />
          </div>

          {/* Categories */}
          <div className="flex flex-wrap justify-center gap-3">
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-4 py-2 rounded-lg font-medium transition-all text-sm ${
                  selectedCategory === category.id
                    ? 'bg-[#FFA500] text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* FAQ Items */}
        <div className="space-y-4">
          {filteredFAQs.length > 0 ? (
            filteredFAQs.map((faq) => (
              <div key={faq.id} className="bg-white rounded-xl shadow-sm border border-gray-200">
                <button
                  onClick={() => toggleItem(faq.id)}
                  className="w-full px-8 py-6 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-900 pr-4">{faq.question}</h3>
                  {expandedItems[faq.id] ? (
                    <FaChevronUp className="text-gray-500 flex-shrink-0" />
                  ) : (
                    <FaChevronDown className="text-gray-500 flex-shrink-0" />
                  )}
                </button>
                
                {expandedItems[faq.id] && (
                  <div className="px-8 pb-6">
                    <div className="border-t border-gray-200 pt-6">
                      <p className="text-gray-600 leading-relaxed">{faq.answer}</p>
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <FaQuestionCircle className="text-6xl text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">No results found</h3>
              <p className="text-gray-500">Try adjusting your search terms or browse different categories.</p>
            </div>
          )}
        </div>

        {/* Still Need Help */}
        <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 mt-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4 text-center">Still have questions?</h2>
          <p className="text-gray-600 text-center mb-6">
            Can't find what you're looking for? Our support team is here to help!
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="mailto:support@guze.com"
              className="bg-[#FFA500] text-white px-6 py-3 rounded-lg font-medium hover:bg-[#FF8C00] transition-colors text-center"
            >
              Email Support
            </a>
            <a
              href="tel:+1234567890"
              className="bg-white text-[#FFA500] border border-[#FFA500] px-6 py-3 rounded-lg font-medium hover:bg-[#FFA500] hover:text-white transition-colors text-center"
            >
              Call Support
            </a>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default FAQ;
