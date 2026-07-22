import { useState, useEffect } from 'react';
import { FaArrowLeft, FaWhatsapp, FaInstagram } from 'react-icons/fa';
import LoadingScreen from '~components/LoadingScreen';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import Seo from '~components/SEO/Seo';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const ContactPage = () => {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [contactInfo, setContactInfo] = useState({});
  const [loading, setLoading] = useState(true);
  const [contactError, setContactError] = useState(null);
  const [recentContacts, setRecentContacts] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsError, setContactsError] = useState('');

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const loadRecentContacts = async () => {
    try {
      setContactsLoading(true);
      setContactsError('');
      const response = await fetch(`${API_BASE_URL}/contact`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to fetch contacts');
      }
      const list = Array.isArray(data.contacts) ? data.contacts : [];
      setRecentContacts(list.slice(0, 10));
    } catch (err) {
      setContactsError(err.message || 'Failed to fetch contacts');
    } finally {
      setContactsLoading(false);
    }
  };

  // Fetch contact information from backend
  useEffect(() => {
    const loadContactInfo = async () => {
      try {
        setLoading(true);
        setContactError(null);
        
        const response = await fetch(`${API_BASE_URL}/contactinfo/public`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          throw new Error(`Contact API error! status: ${response.status}`);
        }

        const data = await response.json();
        
        if (data?.success && data?.data) {
          // Transform contact data into a more usable format
          const contactMap = {};
          data.data.forEach(contact => {
            contactMap[contact.contact_type] = {
              value: contact.contact_value,
              display_name: contact.display_name,
              is_primary: contact.is_primary
            };
          });
          // Also fetch social links from company settings and merge/normalize
          try {
            const socialRes = await fetch(`${API_BASE_URL}/company-settings/public/social`, {
              method: 'GET',
              headers: { 'Content-Type': 'application/json' },
            });
            if (socialRes.ok) {
              const socialData = await socialRes.json();
              if (socialData?.success && socialData?.data) {
                const s = socialData.data;
                // WhatsApp: prefer full url if provided, else phone
                if (s.whatsapp) {
                  const waUrl = s.whatsapp.url || '';
                  const waPhone = s.whatsapp.phone || '';
                  contactMap.whatsapp = {
                    value: waUrl || waPhone || contactMap?.whatsapp?.value || ''
                  };
                }
                // Instagram: prefer profileUrl else username
                if (s.instagram) {
                  const igUrl = s.instagram.profileUrl || s.instagram.url || '';
                  const igUser = s.instagram.username || '';
                  contactMap.instagram = {
                    value: igUrl || igUser || contactMap?.instagram?.value || ''
                  };
                }
                // Optional: merge other socials if needed in future
              }
            }
          } catch {}
          setContactInfo(contactMap);
        } else {
          setContactError('Failed to load contact information');
        }
      } catch (err) {
        setContactError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadContactInfo();
    loadRecentContacts();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');
    // basic validation
    if (!form.first_name || !form.last_name || !form.email) {
      setError('Please fill all required fields.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to submit.');
      }
      setSuccess('Message sent! Please check your email for confirmation.');
      setForm({ first_name: '', last_name: '', email: '', phone: '', notes: '' });
      loadRecentContacts();
    } catch (err) {
      setError(err.message || 'Failed to submit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
    <Seo
      title="Contact Us"
      description="Contact GUZE Kustomz in Kigali, Rwanda. WhatsApp +250 781 532 922, email support@guzekustomz.com, or send us a message through our contact form."
      path="/contact"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'Contact Us' },
      ]}
    />
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-4 sm:gap-6 md:gap-8 lg:gap-20">
          {/* Left Column - Contact Form */}
          <div className="bg-[#FEF7DD] p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl">
            
            {/* Social Links */}
            <div className="flex flex-wrap gap-3 sm:gap-4 mb-4 sm:mb-6">
              {/* WhatsApp Link */}
              {contactInfo.whatsapp && (
                <a 
                  href={contactInfo.whatsapp.value.startsWith('http') ? contactInfo.whatsapp.value : `https://wa.me/${contactInfo.whatsapp.value.replace(/[^\d]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[120px] sm:min-w-[140px] flex items-center justify-center gap-2 
                    bg-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-full 
                    active:translate-y-[1px] hover:translate-y-[-1px] 
                    transition-all duration-200 shadow-[1px_1px_0_0_rgba(0,0,0,0.8)]
                    sm:shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
                >
                  <FaWhatsapp className="text-black text-base sm:text-lg" />
                  <span className="text-black text-sm sm:text-base font-medium">WhatsApp</span>
                </a>
              )}
              
              {/* Instagram Link */}
              {contactInfo.instagram && (
                <a 
                  href={contactInfo.instagram.value.startsWith('http') ? contactInfo.instagram.value : `https://instagram.com/${contactInfo.instagram.value.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[120px] sm:min-w-[140px] flex items-center justify-center gap-2 
                    bg-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-full 
                    active:translate-y-[1px] hover:translate-y-[-1px] 
                    transition-all duration-200 shadow-[1px_1px_0_0_rgba(0,0,0,0.8)]
                    sm:shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
                >
                  <FaInstagram className="text-black text-base sm:text-lg" />
                  <span className="text-black text-sm sm:text-base font-medium">Instagram</span>
                </a>
              )}
              
              {/* Facebook Link */}
              {contactInfo.facebook && (
                <a 
                  href={contactInfo.facebook.value.startsWith('http') ? contactInfo.facebook.value : `https://facebook.com/${contactInfo.facebook.value}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[120px] sm:min-w-[140px] flex items-center justify-center gap-2 
                    bg-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-full 
                    active:translate-y-[1px] hover:translate-y-[-1px] 
                    transition-all duration-200 shadow-[1px_1px_0_0_rgba(0,0,0,0.8)]
                    sm:shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
                >
                  <span className="text-black text-base sm:text-lg font-bold">f</span>
                  <span className="text-black text-sm sm:text-base font-medium">Facebook</span>
                </a>
              )}
              
              {/* Twitter Link */}
              {contactInfo.twitter && (
                <a 
                  href={contactInfo.twitter.value.startsWith('http') ? contactInfo.twitter.value : `https://twitter.com/${contactInfo.twitter.value.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[120px] sm:min-w-[140px] flex items-center justify-center gap-2 
                    bg-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-full 
                    active:translate-y-[1px] hover:translate-y-[-1px] 
                    transition-all duration-200 shadow-[1px_1px_0_0_rgba(0,0,0,0.8)]
                    sm:shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
                >
                  <span className="text-black text-base sm:text-lg font-bold">𝕏</span>
                  <span className="text-black text-sm sm:text-base font-medium">Twitter</span>
                </a>
              )}
              
              {/* Fallback social links if no data is available */}
              {!contactInfo.whatsapp && !contactInfo.instagram && !contactInfo.facebook && !contactInfo.twitter && (
                <>
                  <a href="https://wa.me/yourwhatsappnumber" 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[120px] sm:min-w-[140px] flex items-center justify-center gap-2 
                      bg-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-full 
                      active:translate-y-[1px] hover:translate-y-[-1px] 
                      transition-all duration-200 shadow-[1px_1px_0_0_rgba(0,0,0,0.8)]
                      sm:shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
                  >
                    <FaWhatsapp className="text-black text-base sm:text-lg" />
                    <span className="text-black text-sm sm:text-base font-medium">WhatsApp</span>
                  </a>
                  <a href="https://instagram.com/yourusername" 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[120px] sm:min-w-[140px] flex items-center justify-center gap-2 
                      bg-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-full 
                      active:translate-y-[1px] hover:translate-y-[-1px] 
                      transition-all duration-200 shadow-[1px_1px_0_0_rgba(0,0,0,0.8)]
                      sm:shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
                  >
                    <FaInstagram className="text-black text-base sm:text-lg" />
                    <span className="text-black text-sm sm:text-base font-medium">Instagram</span>
                  </a>
                </>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold mb-4 sm:mb-6 text-black">Contact Us</h2>

            {/* Contact Form */}
            <form className="space-y-3 sm:space-y-4" onSubmit={onSubmit}>
              {error && (
                <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded px-3 py-2">{error}</div>
              )}
              {success && (
                <div className="text-green-700 text-sm bg-green-50 border border-green-200 rounded px-3 py-2">{success}</div>
              )}
              <input
                type="text"
                name="first_name"
                value={form.first_name}
                onChange={onChange}
                placeholder="First Name*"
                className="w-full px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base rounded-xl border border-black 
                focus:outline-none bg-[#FEF7DD] focus:ring-1 focus:ring-[#FEF7DD]
                shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_1px_rgba(0,0,0,0.1)]
                transition-shadow duration-200"
                required
              />
              <input
                type="text"
                name="last_name"
                value={form.last_name}
                onChange={onChange}
                placeholder="Last Name*"
                className="w-full px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base rounded-xl border border-black 
                focus:outline-none bg-[#FEF7DD] focus:ring-1 focus:ring-[#FEF7DD]
                shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_1px_rgba(0,0,0,0.1)]
                transition-shadow duration-200"
                required
              />
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={onChange}
                placeholder="Email Address*"
                className="w-full px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base rounded-xl border border-black 
                focus:outline-none bg-[#FEF7DD] focus:ring-1 focus:ring-[#FEF7DD]
                shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_1px_rgba(0,0,0,0.1)]
                transition-shadow duration-200"
                required
              />
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={onChange}
                placeholder="Phone*"
                className="w-full px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base rounded-xl border border-black 
                focus:outline-none bg-[#FEF7DD] focus:ring-1 focus:ring-[#FEF7DD]
                shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_1px_rgba(0,0,0,0.1)]
                transition-shadow duration-200"
                required
              />
              <textarea
                placeholder="Notes"
                rows="3"
                name="notes"
                value={form.notes}
                onChange={onChange}
                className="w-full px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base rounded-xl border border-black 
                focus:outline-none bg-[#FEF7DD] focus:ring-1 focus:ring-[#FEF7DD]
                shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_1px_rgba(0,0,0,0.1)]
                transition-shadow duration-200"
              ></textarea>
              <button
                type="submit"
                className="w-full sm:w-auto px-6 sm:px-8 py-2 sm:py-2.5 text-sm sm:text-base 
                bg-[#FFA500] text-[#FEF7DD] rounded-full font-semibold 
                hover:bg-[#ffc133] hover:text-[#2c2c6c]
                active:translate-y-[1px] hover:translate-y-[-1px] 
                transition-all duration-200 shadow-[1px_1px_0_0_rgba(128,128,128,0.8)]
                sm:shadow-[2px_2px_0_0_rgba(128,128,128,0.8)]"
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            </form>

            {/* Recent Contacts Table 
            <div className="mt-8 bg-white/70 rounded-2xl p-4 shadow-inner">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-black">Recent Contact Messages</h3>
                  <p className="text-sm text-gray-600">
                    You can send multiple messages even if they share the same email.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadRecentContacts}
                  className="self-start sm:self-auto px-4 py-2 text-sm font-semibold bg-[#333B8A] text-white rounded-full hover:bg-[#2c2c6c] transition-colors"
                  disabled={contactsLoading}
                >
                  {contactsLoading ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>

              {contactsError && (
                <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded px-3 py-2 mb-3">
                  {contactsError}
                </div>
              )}

              {contactsLoading ? (
                <div className="flex items-center justify-center py-6 gap-2 text-gray-600">
                  <BlueSmokeLoader size={24} text="" />
                  <span>Loading contacts...</span>
                </div>
              ) : recentContacts.length === 0 ? (
                <div className="text-gray-500 text-sm py-4 text-center">
                  No messages yet. Be the first to contact us!
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#333B8A] text-white">
                      <tr>
                        <th className="px-4 py-2">Name</th>
                        <th className="px-4 py-2">Email</th>
                        <th className="px-4 py-2 hidden lg:table-cell">Phone</th>
                        <th className="px-4 py-2 hidden md:table-cell">Message</th>
                        <th className="px-4 py-2">Date</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {recentContacts.map((contact) => (
                        <tr key={contact.id}>
                          <td className="px-4 py-2 font-medium text-gray-900">
                            {contact.first_name} {contact.last_name}
                          </td>
                          <td className="px-4 py-2 text-gray-700">{contact.email}</td>
                          <td className="px-4 py-2 text-gray-600 hidden lg:table-cell">
                            {contact.phone || '—'}
                          </td>
                          <td className="px-4 py-2 text-gray-600 hidden md:table-cell">
                            {contact.notes ? contact.notes.slice(0, 80) + (contact.notes.length > 80 ? '…' : '') : '—'}
                          </td>
                          <td className="px-4 py-2 text-gray-500 text-xs">
                            {contact.created_at ? new Date(contact.created_at).toLocaleString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            */}
          </div>
          

          {/* Right Column - Contact Info */}
          <div className="bg-[#FEF7DD] p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl">
            <h2 className="text-xl sm:text-2xl text-black md:text-3xl font-bold mb-3 sm:mb-4">Have a question?</h2>
            <p className="text-black text-sm sm:text-base md:text-lg mb-6 sm:mb-8">
              Feel free to contact us whenever you have a question and/or suggestion
            </p>

            {/* Contact Details */}
            <div className="space-y-4 sm:space-y-6 mb-6 sm:mb-8">
              {loading ? (
                <LoadingScreen text="Loading contact information..." bgClassName="bg-transparent" />
              ) : contactError ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-700 text-sm">
                    <strong>Error loading contact info:</strong> {contactError}
                  </p>
                  <p className="text-red-600 text-xs mt-2">
                    Using fallback contact information below.
                  </p>
                </div>
              ) : (
                <>
                  {/* Email */}
                  {contactInfo.email && (
                    <div>
                      <h3 className="text-lg text-black sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2">Email</h3>
                      <p className="text-black text-sm sm:text-base md:text-lg">{contactInfo.email.value}</p>
                    </div>
                  )}
                  
                  {/* Phone */}
                  {contactInfo.phone && (
                    <div>
                      <h3 className="text-lg text-black sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2">Phone</h3>
                      <p className="text-black text-sm sm:text-base md:text-lg">{contactInfo.phone.value}</p>
                    </div>
                  )}
                  
                  {/* Address */}
                  {contactInfo.address && (
                    <div>
                      <h3 className="text-lg text-black sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2">Address</h3>
                      <p className="text-black text-sm sm:text-base md:text-lg whitespace-pre-line">
                        {contactInfo.address.value}
                      </p>
                    </div>
                  )}
                  
                  {/* Business Hours */}
                  {contactInfo.business_hours && (
                    <div>
                      <h3 className="text-lg text-black sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2">Business Hours</h3>
                      <p className="text-black text-sm sm:text-base md:text-lg">{contactInfo.business_hours.value}</p>
                    </div>
                  )}
                 
                  
                  {/* Fallback contact info if no data is available */}
                  {Object.keys(contactInfo).length === 0 && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-lg text-black sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2">Email</h3>
                        <p className="text-black text-sm sm:text-base md:text-lg">guzecreatives@gmail.com</p>
                      </div>
                      <div>
                        <h3 className="text-lg text-black sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2">Phone</h3>
                        <p className="text-black text-sm sm:text-base md:text-lg">+250 794 522 647</p>
                      </div>
                      <div>
                        <h3 className="text-lg text-black sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2">Address</h3>
                        <p className="text-black text-sm sm:text-base md:text-lg">
                          Kigali,<br />Rwanda
                        </p>
                      </div>
                      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-yellow-800 text-sm">
                          <strong>Note:</strong> Contact information is being loaded from our database. 
                          If you don't see the information above, please refresh the page.
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Map */}
            <div className="h-40 sm:h-48 md:h-64 w-full rounded-lg sm:rounded-xl overflow-hidden shadow">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d255281.19891666543!2d30.103516!3d-1.944276!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x19dca4258ed8e797%3A0xf32b36a5411d0bc8!2sKigali%2C%20Rwanda!5e0!3m2!1sen!2s!4v1709697436099!5m2!1sen!2s"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>

          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default ContactPage;
