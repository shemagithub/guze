import { Link } from 'react-router-dom';
import { FaFacebookF, FaTwitter, FaInstagram, FaApple } from 'react-icons/fa';
import { SiTiktok } from 'react-icons/si';
import { useEffect, useState } from 'react';
import { API_BASE_URL } from '~config/api';

const PlayGlyph = ({ className = '' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path fill="#EA4335" d="M3.6 2.4l10.1 9.6L3.6 21.6V2.4z" />
    <path fill="#FBBC04" d="M15.2 12l2.7-2.6 3.5 2-3.5 2.1L15.2 12z" />
    <path fill="#4285F4" d="M3.6 2.4L15.2 12l2.7-2.6L3.6 2.4z" />
    <path fill="#34A853" d="M3.6 21.6L17.9 14.1 15.2 12 3.6 21.6z" />
  </svg>
);

const StoreBadge = ({ href, kind }) => {
  const isApple = kind === 'apple';
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex w-full min-w-0 items-center gap-2 rounded-xl border-2 border-black/30 bg-[#FFA500] px-2.5 py-2
        text-black shadow-[2px_2px_0_rgba(0,0,0,0.18)] transition-all duration-300
        hover:-translate-y-0.5 hover:bg-[#2c2c6c] hover:text-white hover:shadow-[4px_4px_0_rgba(44,44,108,0.35)]
        sm:gap-3 sm:rounded-2xl sm:px-3 sm:py-2.5 lg:max-w-[220px]"
      aria-label={isApple ? 'Download on the App Store' : 'Get it on Google Play'}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black text-white
        transition-colors group-hover:bg-white group-hover:text-[#2c2c6c] sm:h-10 sm:w-10 sm:rounded-xl">
        {isApple ? (
          <FaApple className="text-base sm:text-xl" />
        ) : (
          <PlayGlyph className="h-4 w-4 sm:h-5 sm:w-5" />
        )}
      </span>
      <span className="min-w-0 text-left leading-tight">
        <span className="block text-[8px] font-semibold uppercase tracking-[0.08em] text-black/70 group-hover:text-white/80 sm:text-[10px] sm:tracking-[0.14em]">
          {isApple ? 'Download on' : 'Get it on'}
        </span>
        <span className="block text-[11px] font-extrabold text-black group-hover:text-white sm:text-sm md:text-base">
          {isApple ? 'App Store' : 'Google Play'}
        </span>
      </span>
    </a>
  );
};

const Footer = () => {
  const [branding, setBranding] = useState({
    company_name: 'GUZE',
    company_logo_url: '',
    app_store_url: '',
    play_store_url: '',
  });
  const [social, setSocial] = useState({ whatsapp: null, instagram: null, facebook: null, twitter: null, tiktok: null });
  const [email, setEmail] = useState('');
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [subscriptionMessage, setSubscriptionMessage] = useState('');

  useEffect(() => {
    const loadBranding = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/company-settings/public/basic`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.success && data?.data) {
          setBranding({
            company_name: data.data.company_name || 'GUZE',
            company_logo_url: data.data.company_logo_url || '',
            app_store_url: String(data.data.app_store_url || '').trim(),
            play_store_url: String(data.data.play_store_url || '').trim(),
          });
        }
      } catch (e) {
        // fallback remains default branding
      }
    };
    const loadSocial = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/company-settings/public/social`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.success && data?.data) {
          setSocial(data.data);
        }
      } catch (e) {}
    };
    loadBranding();
    loadSocial();
  }, []);

  const handleSubscription = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setSubscriptionMessage('Please enter your email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setSubscriptionMessage('Please enter a valid email address');
      return;
    }

    setSubscriptionLoading(true);
    setSubscriptionMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: email.trim() })
      });

      const data = await response.json();

      if (data.success) {
        if (data.alreadySubscribed) {
          setSubscriptionMessage('You are already subscribed to our newsletter!');
        } else {
          setSubscriptionMessage('Successfully subscribed! Please check your email for confirmation.');
          setEmail('');
        }
      } else {
        setSubscriptionMessage(data.message || 'Subscription failed. Please try again.');
      }
    } catch (error) {
      setSubscriptionMessage('Network error. Please try again later.');
    } finally {
      setSubscriptionLoading(false);
    }
  };

  const footerLinks = {
    company: [
      { name: "About Us", path: "/aboutus" },
      { name: "Our Services", path: "/services" },
      { name: "Contact Us", path: "/contact" },
      { name: "FAQ", path: "/faq" },
    ],
    services: [
      { name: "Custom Shoes", path: "/store" },
      { name: "Art Gallery", path: "/artgallery" },
      { name: "Custom Orders", path: "/custom-order" },
      { name: "GuzeQuill Books", path: "/guzequill" },
    ],
    support: [
      { name: "Help Center", path: "/help" },
      { name: "Returns Policy", path: "/returns" },
      { name: "Terms of Service", path: "/terms" },
      { name: "Privacy Policy", path: "/privacy" },
    ]
  };

  const socialLinks = [
    { Icon: FaFacebookF, label: 'Facebook', url: social?.facebook?.url || 'https://facebook.com' },
    { Icon: FaTwitter, label: 'Twitter', url: social?.twitter?.url || 'https://twitter.com' },
    { Icon: FaInstagram, label: 'Instagram', url: social?.instagram?.url || 'https://instagram.com' },
    { Icon: SiTiktok, label: 'TikTok', url: social?.tiktok?.url || 'https://tiktok.com' },
  ];

  const hasAppLinks = Boolean(branding.app_store_url || branding.play_store_url);

  return (
    <footer className="bg-gradient-to-br from-[#333B8A] to-[#333B8A] pt-8 sm:pt-12 pb-28 sm:pb-24 md:pb-28 lg:pb-28 xl:pb-6">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6">
        <div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8 pb-6 sm:pb-8 md:pb-10
          border-b border-black/20 ${hasAppLinks ? 'lg:grid-cols-12' : 'lg:grid-cols-12'}`}>

          <div className="col-span-2 sm:col-span-2 md:col-span-3 lg:col-span-4 mb-4 sm:mb-6 md:mb-0">
            <div className="flex items-center gap-3 mb-4">
              <p className="text-3xl sm:text-5xl font-black tracking-wide text-white font-['Montserrat']">
                {branding.company_name}
              </p>
            </div>
            <p className="text-black/90 text-xs sm:text-base font-medium mb-4 sm:mb-6">
              Where creativity meets craftsmanship. We specialize in bringing your unique style to life through custom fashion, bespoke shoe designs, and vibrant graphic art.
            </p>

            <form onSubmit={handleSubscription} className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <input
                type="email"
                placeholder="Enter Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#ece2c6] border-2 border-black/30
                  text-black placeholder-black/70 font-medium
                  focus:outline-none focus:bg-white/50 focus:border-black transition-all
                  disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={subscriptionLoading}
                required
              />
              <button
                type="submit"
                disabled={subscriptionLoading}
                className="px-4 sm:px-6 py-2 sm:py-2.5 rounded-full bg-[#FFA500] text-white
                  font-bold hover:bg-[#333B8A] transition-all duration-300
                  shadow-[4px_4px_10px_rgba(0,0,0,0.15)] hover:shadow-[6px_6px_15px_rgba(0,0,0,0.2)]
                  disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#FFA500]"
              >
                {subscriptionLoading ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>

            {subscriptionMessage && (
              <div className={`mt-3 p-3 rounded-lg text-sm font-medium ${
                subscriptionMessage.includes('Successfully') || subscriptionMessage.includes('already subscribed')
                  ? 'bg-green-100 text-green-800 border border-green-200'
                  : 'bg-red-100 text-red-800 border border-red-200'
              }`}>
                {subscriptionMessage}
              </div>
            )}
          </div>

          <div className={`col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2 ${hasAppLinks ? 'lg:col-start-5' : 'lg:col-start-6'}`}>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold mb-3 sm:mb-4 md:mb-5 text-black">Company</h3>
            <ul className="space-y-2 md:space-y-3">
              {footerLinks.company.map((link, index) => (
                <li key={index}>
                  <Link
                    to={link.path}
                    className="text-black/90 hover:text-[#2c2c6c] transition-colors duration-300
                      text-xs sm:text-base md:text-lg font-medium block"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-1 sm:col-span-1 md:col-span-1 lg:col-span-2">
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold mb-3 sm:mb-4 md:mb-5 text-black">Services</h3>
            <ul className="space-y-2 md:space-y-3">
              {footerLinks.services.map((link, index) => (
                <li key={index}>
                  <Link
                    to={link.path}
                    className="text-black/90 hover:text-[#2c2c6c] transition-colors duration-300
                      text-xs sm:text-base md:text-lg font-medium block"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support + Get the app share one row on phones */}
          <div
            className={`col-span-2 grid grid-cols-2 gap-3 sm:gap-4 md:col-span-3 md:gap-6 ${
              hasAppLinks ? 'lg:contents' : ''
            }`}
          >
            <div className={`${hasAppLinks ? 'col-span-1' : 'col-span-2'} md:col-span-1 lg:col-span-2`}>
              <h3 className="text-base sm:text-lg md:text-xl font-extrabold mb-3 sm:mb-4 md:mb-5 text-black">Support</h3>
              <ul className="space-y-2 md:space-y-3">
                {footerLinks.support.map((link, index) => (
                  <li key={index}>
                    <Link
                      to={link.path}
                      className="text-black/90 hover:text-[#2c2c6c] transition-colors duration-300
                        text-xs sm:text-base md:text-lg font-medium block"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {hasAppLinks && (
              <div className="col-span-1 md:col-span-1 lg:col-span-2 min-w-0">
                <h3 className="text-base sm:text-lg md:text-xl font-extrabold mb-3 sm:mb-4 md:mb-5 text-black">
                  Get the app
                </h3>
                <div className="flex flex-col gap-2 sm:gap-2.5 lg:max-w-[220px]">
                  {branding.app_store_url && (
                    <StoreBadge href={branding.app_store_url} kind="apple" />
                  )}
                  {branding.play_store_url && (
                    <StoreBadge href={branding.play_store_url} kind="play" />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-center
          pt-4 sm:pt-6 md:pt-8 gap-3 sm:gap-4 md:gap-6 pb-4 md:pb-8 lg:pb-10 xl:pb-4">
          <p className="text-black/90 text-xs sm:text-sm md:text-base font-medium order-2 sm:order-1">
            © {new Date().getFullYear()} <span className="text-white font-['Montserrat'] font-bold">{branding.company_name}</span>
            <span className="hidden sm:inline">. All rights reserved.</span>
          </p>
          <div className="flex items-center gap-2 sm:gap-3 md:gap-4 order-1 sm:order-2">
            {socialLinks.map((socialLink) => {
              const { Icon, label, url } = socialLink;
              return (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit GUZE Kustomz on ${label}`}
                className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full bg-[#FFA500] flex items-center justify-center
                  hover:bg-[#2c2c6c] hover:scale-110 transition-all duration-300
                  shadow-[2px_2px_8px_rgba(0,0,0,0.1)]
                  hover:shadow-[4px_4px_12px_rgba(0,0,0,0.2)]
                  text-black hover:text-white"
              >
                <Icon className="text-base sm:text-lg md:text-xl" aria-hidden="true" />
              </a>
            );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
