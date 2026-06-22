import React from 'react';

const Privacy = () => {
  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-6">Privacy Policy</h1>
        <p className="text-gray-700 mb-8">Last updated: {new Date().toLocaleDateString()}</p>

        <div className="space-y-8 text-gray-800 leading-relaxed">
          <section>
            <h2 className="text-2xl font-semibold mb-3">Introduction</h2>
            <p>
              We value your privacy. This Privacy Policy explains how we collect, use, and safeguard
              your information when you use our website and services. By using our site, you agree to
              the collection and use of information in accordance with this policy.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">Information We Collect</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Account details such as name, email, and phone number</li>
              <li>Order and payment information necessary to fulfill purchases</li>
              <li>Shipping and billing addresses you provide</li>
              <li>Usage data such as pages visited, time on site, and device information</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">How We Use Your Information</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>To provide and maintain our services</li>
              <li>To process orders, payments, and deliveries</li>
              <li>To communicate with you about your account, orders, and support</li>
              <li>To improve our products, services, and customer experience</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">Data Sharing</h2>
            <p>
              We do not sell your personal information. We may share data with trusted third parties
              who assist us in operating our website, conducting our business, or servicing you,
              so long as those parties agree to keep this information confidential.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">Security</h2>
            <p>
              We implement reasonable security measures to protect your personal information. However,
              no method of transmission over the Internet or electronic storage is 100% secure.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">Your Choices</h2>
            <p>
              You can update your account information from your profile settings. If you wish to delete
              your account or have questions about your data, contact our support team.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3">Contact Us</h2>
            <p>
              For any privacy-related questions, please contact us at
              <span className="font-semibold"> support@guze.com</span>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Privacy;


