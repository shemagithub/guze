import { useState, useEffect, useRef } from 'react';
import { FaSearch } from 'react-icons/fa';
import { useNavigate, useLocation } from 'react-router-dom';
import { listAddresses } from '~api/userService.js';
import { useAuth } from '~contexts/AuthContext';
import { navigateToCheckout } from '~utils/checkoutAuth';
import PhoneInput from '~components/PhoneInput';

export const countries = [
  { code: 'AF', name: 'Afghanistan', flag: '🇦🇫' },
  { code: 'AL', name: 'Albania', flag: '🇦🇱' },
  { code: 'DZ', name: 'Algeria', flag: '🇩🇿' },
  { code: 'AD', name: 'Andorra', flag: '🇦🇩' },
  { code: 'AO', name: 'Angola', flag: '🇦🇴' },
  { code: 'AG', name: 'Antigua and Barbuda', flag: '🇦🇬' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
  { code: 'AM', name: 'Armenia', flag: '🇦🇲' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'AT', name: 'Austria', flag: '🇦🇹' },
  { code: 'AZ', name: 'Azerbaijan', flag: '🇦🇿' },
  { code: 'BS', name: 'Bahamas', flag: '🇧🇸' },
  { code: 'BH', name: 'Bahrain', flag: '🇧🇭' },
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩' },
  { code: 'BB', name: 'Barbados', flag: '🇧🇧' },
  { code: 'BY', name: 'Belarus', flag: '🇧🇾' },
  { code: 'BE', name: 'Belgium', flag: '🇧🇪' },
  { code: 'BZ', name: 'Belize', flag: '🇧🇿' },
  { code: 'BJ', name: 'Benin', flag: '🇧🇯' },
  { code: 'BT', name: 'Bhutan', flag: '🇧🇹' },
  { code: 'BO', name: 'Bolivia', flag: '🇧🇴' },
  { code: 'BA', name: 'Bosnia and Herzegovina', flag: '🇧🇦' },
  { code: 'BW', name: 'Botswana', flag: '🇧🇼' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'BN', name: 'Brunei', flag: '🇧🇳' },
  { code: 'BG', name: 'Bulgaria', flag: '🇧🇬' },
  { code: 'BF', name: 'Burkina Faso', flag: '🇧🇫' },
  { code: 'BI', name: 'Burundi', flag: '🇧🇮' },
  { code: 'KH', name: 'Cambodia', flag: '🇰🇭' },
  { code: 'CM', name: 'Cameroon', flag: '🇨🇲' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'CV', name: 'Cape Verde', flag: '🇨🇻' },
  { code: 'CF', name: 'Central African Republic', flag: '🇨🇫' },
  { code: 'TD', name: 'Chad', flag: '🇹🇩' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱' },
  { code: 'CN', name: 'China', flag: '🇨🇳' },
  { code: 'CO', name: 'Colombia', flag: '🇨🇴' },
  { code: 'KM', name: 'Comoros', flag: '🇰🇲' },
  { code: 'CG', name: 'Congo', flag: '🇨🇬' },
  { code: 'CR', name: 'Costa Rica', flag: '🇨🇷' },
  { code: 'HR', name: 'Croatia', flag: '🇭🇷' },
  { code: 'CU', name: 'Cuba', flag: '🇨🇺' },
  { code: 'CY', name: 'Cyprus', flag: '🇨🇾' },
  { code: 'CZ', name: 'Czech Republic', flag: '🇨🇿' },
  { code: 'DK', name: 'Denmark', flag: '🇩🇰' },
  { code: 'DJ', name: 'Djibouti', flag: '🇩🇯' },
  { code: 'DM', name: 'Dominica', flag: '🇩🇲' },
  { code: 'DO', name: 'Dominican Republic', flag: '🇩🇴' },
  { code: 'EC', name: 'Ecuador', flag: '🇪🇨' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬' },
  { code: 'SV', name: 'El Salvador', flag: '🇸🇻' },
  { code: 'GQ', name: 'Equatorial Guinea', flag: '🇬🇶' },
  { code: 'ER', name: 'Eritrea', flag: '🇪🇷' },
  { code: 'EE', name: 'Estonia', flag: '🇪🇪' },
  { code: 'ET', name: 'Ethiopia', flag: '🇪🇹' },
  { code: 'FJ', name: 'Fiji', flag: '🇫🇯' },
  { code: 'FI', name: 'Finland', flag: '🇫🇮' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'GA', name: 'Gabon', flag: '🇬🇦' },
  { code: 'GM', name: 'Gambia', flag: '🇬🇲' },
  { code: 'GE', name: 'Georgia', flag: '🇬🇪' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'GH', name: 'Ghana', flag: '🇬🇭' },
  { code: 'GR', name: 'Greece', flag: '🇬🇷' },
  { code: 'GD', name: 'Grenada', flag: '🇬🇩' },
  { code: 'GT', name: 'Guatemala', flag: '🇬🇹' },
  { code: 'GN', name: 'Guinea', flag: '🇬🇳' },
  { code: 'GW', name: 'Guinea-Bissau', flag: '🇬🇼' },
  { code: 'GY', name: 'Guyana', flag: '🇬🇾' },
  { code: 'HT', name: 'Haiti', flag: '🇭🇹' },
  { code: 'HN', name: 'Honduras', flag: '🇭🇳' },
  { code: 'HU', name: 'Hungary', flag: '🇭🇺' },
  { code: 'IS', name: 'Iceland', flag: '🇮🇸' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'IR', name: 'Iran', flag: '🇮🇷' },
  { code: 'IQ', name: 'Iraq', flag: '🇮🇶' },
  { code: 'IE', name: 'Ireland', flag: '🇮🇪' },
  { code: 'IL', name: 'Israel', flag: '🇮🇱' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'JM', name: 'Jamaica', flag: '🇯🇲' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'JO', name: 'Jordan', flag: '🇯🇴' },
  { code: 'KZ', name: 'Kazakhstan', flag: '🇰🇿' },
  { code: 'KE', name: 'Kenya', flag: '🇰🇪' },
  { code: 'KI', name: 'Kiribati', flag: '🇰🇮' },
  { code: 'KP', name: 'North Korea', flag: '🇰🇵' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷' },
  { code: 'KW', name: 'Kuwait', flag: '🇰🇼' },
  { code: 'KG', name: 'Kyrgyzstan', flag: '🇰🇬' },
  { code: 'LA', name: 'Laos', flag: '🇱🇦' },
  { code: 'LV', name: 'Latvia', flag: '🇱🇻' },
  { code: 'LB', name: 'Lebanon', flag: '🇱🇧' },
  { code: 'LS', name: 'Lesotho', flag: '🇱🇸' },
  { code: 'LR', name: 'Liberia', flag: '🇱🇷' },
  { code: 'LY', name: 'Libya', flag: '🇱🇾' },
  { code: 'LI', name: 'Liechtenstein', flag: '🇱🇮' },
  { code: 'LT', name: 'Lithuania', flag: '🇱🇹' },
  { code: 'LU', name: 'Luxembourg', flag: '🇱🇺' },
  { code: 'MG', name: 'Madagascar', flag: '🇲🇬' },
  { code: 'MW', name: 'Malawi', flag: '🇲🇼' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾' },
  { code: 'MV', name: 'Maldives', flag: '🇲🇻' },
  { code: 'ML', name: 'Mali', flag: '🇲🇱' },
  { code: 'MT', name: 'Malta', flag: '🇲🇹' },
  { code: 'MH', name: 'Marshall Islands', flag: '🇲🇭' },
  { code: 'MR', name: 'Mauritania', flag: '🇲🇷' },
  { code: 'MU', name: 'Mauritius', flag: '🇲🇺' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
  { code: 'FM', name: 'Micronesia', flag: '🇫🇲' },
  { code: 'MD', name: 'Moldova', flag: '🇲🇩' },
  { code: 'MC', name: 'Monaco', flag: '🇲🇨' },
  { code: 'MN', name: 'Mongolia', flag: '🇲🇳' },
  { code: 'ME', name: 'Montenegro', flag: '🇲🇪' },
  { code: 'MA', name: 'Morocco', flag: '🇲🇦' },
  { code: 'MZ', name: 'Mozambique', flag: '🇲🇿' },
  { code: 'MM', name: 'Myanmar', flag: '🇲🇲' },
  { code: 'NA', name: 'Namibia', flag: '🇳🇦' },
  { code: 'NR', name: 'Nauru', flag: '🇳🇷' },
  { code: 'NP', name: 'Nepal', flag: '🇳🇵' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'NZ', name: 'New Zealand', flag: '🇳🇿' },
  { code: 'NI', name: 'Nicaragua', flag: '🇳🇮' },
  { code: 'NE', name: 'Niger', flag: '🇳🇪' },
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
  { code: 'NO', name: 'Norway', flag: '🇳🇴' },
  { code: 'OM', name: 'Oman', flag: '🇴🇲' },
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰' },
  { code: 'PW', name: 'Palau', flag: '🇵🇼' },
  { code: 'PA', name: 'Panama', flag: '🇵🇦' },
  { code: 'PG', name: 'Papua New Guinea', flag: '🇵🇬' },
  { code: 'PY', name: 'Paraguay', flag: '🇵🇾' },
  { code: 'PE', name: 'Peru', flag: '🇵🇪' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
  { code: 'QA', name: 'Qatar', flag: '🇶🇦' },
  { code: 'RO', name: 'Romania', flag: '🇷🇴' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺' },
  { code: 'RW', name: 'Rwanda', flag: '🇷🇼' },
  { code: 'KN', name: 'Saint Kitts and Nevis', flag: '🇰🇳' },
  { code: 'LC', name: 'Saint Lucia', flag: '🇱🇨' },
  { code: 'VC', name: 'Saint Vincent and the Grenadines', flag: '🇻🇨' },
  { code: 'WS', name: 'Samoa', flag: '🇼🇸' },
  { code: 'SM', name: 'San Marino', flag: '🇸🇲' },
  { code: 'ST', name: 'São Tomé and Príncipe', flag: '🇸🇹' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'SN', name: 'Senegal', flag: '🇸🇳' },
  { code: 'RS', name: 'Serbia', flag: '🇷🇸' },
  { code: 'SC', name: 'Seychelles', flag: '🇸🇨' },
  { code: 'SL', name: 'Sierra Leone', flag: '🇸🇱' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
  { code: 'SK', name: 'Slovakia', flag: '🇸🇰' },
  { code: 'SI', name: 'Slovenia', flag: '🇸🇮' },
  { code: 'SB', name: 'Solomon Islands', flag: '🇸🇧' },
  { code: 'SO', name: 'Somalia', flag: '🇸🇴' },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦' },
  { code: 'SS', name: 'South Sudan', flag: '🇸🇸' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰' },
  { code: 'SD', name: 'Sudan', flag: '🇸🇩' },
  { code: 'SR', name: 'Suriname', flag: '🇸🇷' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪' },
  { code: 'CH', name: 'Switzerland', flag: '🇨🇭' },
  { code: 'SY', name: 'Syria', flag: '🇸🇾' },
  { code: 'TW', name: 'Taiwan', flag: '🇹🇼' },
  { code: 'TJ', name: 'Tajikistan', flag: '🇹🇯' },
  { code: 'TZ', name: 'Tanzania', flag: '🇹🇿' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭' },
  { code: 'TL', name: 'Timor-Leste', flag: '🇹🇱' },
  { code: 'TG', name: 'Togo', flag: '🇹🇬' },
  { code: 'TO', name: 'Tonga', flag: '🇹🇴' },
  { code: 'TT', name: 'Trinidad and Tobago', flag: '🇹🇹' },
  { code: 'TN', name: 'Tunisia', flag: '🇹🇳' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷' },
  { code: 'TM', name: 'Turkmenistan', flag: '🇹🇲' },
  { code: 'TV', name: 'Tuvalu', flag: '🇹🇻' },
  { code: 'UG', name: 'Uganda', flag: '🇺🇬' },
  { code: 'UA', name: 'Ukraine', flag: '🇺🇦' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'UY', name: 'Uruguay', flag: '🇺🇾' },
  { code: 'UZ', name: 'Uzbekistan', flag: '🇺🇿' },
  { code: 'VU', name: 'Vanuatu', flag: '🇻🇺' },
  { code: 'VA', name: 'Vatican City', flag: '🇻🇦' },
  { code: 'VE', name: 'Venezuela', flag: '🇻🇪' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'YE', name: 'Yemen', flag: '🇾🇪' },
  { code: 'ZM', name: 'Zambia', flag: '🇿🇲' },
  { code: 'ZW', name: 'Zimbabwe', flag: '🇿🇼' }
];

const Paymentinformation = ({ onSubmit, onCountryChange, cartData, fromCart }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const [selectedCountry, setSelectedCountry] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const hasLoadedAddressRef = useRef(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    address2: '',
    state: '',
    postalCode: '',
    city: '',
    sameAddress: true
  });

  const filteredCountries = countries.filter(country =>
    country.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCountrySelect = (country) => {
    setSelectedCountry(country);
    setIsOpen(false);
    setSearchQuery('');
    if (onCountryChange) onCountryChange(country);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // When sameAddress is checked, load the latest saved address and prefill fields (once per enable)
  useEffect(() => {
    async function loadSavedAddress() {
      try {
        const res = await listAddresses();
        const addr = (res.addresses && res.addresses[0]) || null;
        if (!addr) {
          alert('No saved address found on your account. Please enter your address.');
          setFormData(prev => ({ ...prev, sameAddress: false }));
          return;
        }
        setFormData(prev => ({
          ...prev,
          firstName: addr.first_name || prev.firstName,
          lastName: addr.last_name || prev.lastName,
          email: addr.email || prev.email,
          phone: addr.phone || prev.phone,
          address: addr.street_address || prev.address,
          address2: addr.street_address2 || prev.address2,
          state: addr.province || prev.state,
          postalCode: addr.zip_code || prev.postalCode,
          city: addr.city || prev.city
        }));
        // Robust country match by name (case-insensitive) or ISO code
        const trimmed = (addr.country || '').trim();
        const match = countries.find(c => c.name.toLowerCase() === trimmed.toLowerCase())
          || countries.find(c => c.code.toLowerCase() === trimmed.toLowerCase());
        if (match) {
          setSelectedCountry(match);
          if (onCountryChange) onCountryChange(match);
        } else if (trimmed) {
          const custom = { code: '', name: trimmed, flag: '' };
          setSelectedCountry(custom);
          if (onCountryChange) onCountryChange(custom);
        }
      } catch (err) {
        alert('Failed to load your saved address. Please enter your address.');
        setFormData(prev => ({ ...prev, sameAddress: false }));
      }
    }
    if (formData.sameAddress && !hasLoadedAddressRef.current) {
      hasLoadedAddressRef.current = true;
      loadSavedAddress();
    }
  }, [formData.sameAddress]);

  // Reset the one-time load guard when user disables the sameAddress option
  useEffect(() => {
    if (!formData.sameAddress) {
      hasLoadedAddressRef.current = false;
    }
  }, [formData.sameAddress]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedCountry) {
      alert('Please select a country');
      return;
    }
    
    // Prepare form data
    const preparedFormData = {
      ...formData,
      country: selectedCountry?.name || ''
    };
    
    // If onSubmit prop is provided (inline form), use it
    if (onSubmit) {
      onSubmit(preparedFormData);
      return;
    }
    
    // Otherwise, navigate to checkout (original behavior)
    const productDetails = location.state?.productDetails;
    const cartData = location.state?.cartData;
    const fromCart = location.state?.fromCart;
    
    navigateToCheckout(navigate, isAuthenticated, {
      formData: preparedFormData,
      productDetails: productDetails,
      cartData: cartData,
      fromCart: fromCart,
      fromPayment: true,
    });
  };

  const fieldsDisabled = formData.sameAddress;

  return (
    <div className="shadow-xl rounded-2xl sm:rounded-2xl overflow-hidden">
    <div className="p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl mb-4 font-bold text-gray-900 ml-0">
              Payment Details
            </h2>
        <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl px-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="flex items-center gap-2 mt-4 md:col-span-2 max-w-3xl">
              <input
                type="checkbox"
                id="sameAddress"
                name="sameAddress"
                checked={formData.sameAddress}
                onChange={handleInputChange}
                className="w-6 h-6 text-white border-2 justify-center items-center border-black rounded-none
                  cursor-pointer focus:ring-0 focus:ring-offset-0
                  checked:bg-[#FFA500] appearance-none relative
                   hover:shadow-md
                  checked:after:content-[''] checked:after:absolute 
                  checked:after:top-1/2 checked:after:left-1/2 
                  checked:after:-translate-x-1/2 checked:after:-translate-y-1/2
                  checked:after:border-r-2 checked:after:border-b-2
                  checked:after:border-white checked:after:w-2 checked:after:h-4
                  checked:after:transform checked:after:rotate-45"
              />
              <label htmlFor="sameAddress" className="text-sm sm:text-base text-gray-700 cursor-pointer">
                Shipping address is same as billing address
              </label>
            </div>
            <div className="flex flex-row gap-4 items-center md:col-span-2 max-w-3xl">
                <div className="flex-1">
                <input 
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  placeholder='First Name*'
                  disabled={fieldsDisabled}
                  className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD]
                    focus:outline-none focus:ring-[#2c2c6c] 
                     hover:shadow-md disabled:opacity-70"
                  required
                />
              </div>

              <div className="flex-1">
                <input 
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  placeholder='Last Name*'
                  disabled={fieldsDisabled}
                  className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD]
                    focus:outline-none focus:ring-[#2c2c6c]   
                     hover:shadow-md disabled:opacity-70"
                  required
                />
              </div>
              </div>

              <div className="md:col-span-2 max-w-3xl">
                <input 
                  type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                  placeholder='Email Address*'
                  disabled={fieldsDisabled}
                  className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD] disabled:opacity-70"
                  required
                />
              </div>

              <div className="md:col-span-2 max-w-3xl">
                <PhoneInput
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="Phone*"
                  disabled={fieldsDisabled}
                  required
                  variant="cream"
                  className="h-12 lg:h-14"
                  inputClassName="h-12 lg:h-14 py-0 text-sm lg:text-base"
                  selectClassName="h-12 lg:h-14 py-0 text-sm lg:text-base"
                />
              </div>



              <div className="md:col-span-2 max-w-3xl">
                <input 
                  type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                  placeholder='Street Address*'
                  disabled={fieldsDisabled}
                  className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD] disabled:opacity-70"
                  required
                />
              </div>

              <div className="md:col-span-2 max-w-3xl">
                <input 
                  type="text"
                name="address2"
                value={formData.address2}
                onChange={handleInputChange}
                  placeholder='Street Address Line 2 (Optional)'
                  disabled={fieldsDisabled}
                  className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD] disabled:opacity-70"
                />
              </div>

              <div className="flex flex-row gap-4 items-center md:col-span-2 max-w-3xl">
              <div className="flex-1">
                <div className="relative">
                  <div 
                    className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD]
                        focus:outline-none focus:ring-[#ffb400]/20 focus:border-[#000000]
                      duration-300 cursor-pointer flex items-center justify-between disabled:opacity-70"
                    onClick={() => { if (!fieldsDisabled) setIsOpen(!isOpen); }}
                  >
                    {selectedCountry ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{selectedCountry.flag}</span>
                        <span>{selectedCountry.name}</span>
                      </div>
                    ) : (
                      <span className="text-gray-500 text-xs sm:text-sm md:text-base">Select Country*</span>
                    )}
                    <div className="absolute right-0 top-0 h-full pr-3 flex items-center pointer-events-none">
                      <div className="h-[100%] w-px bg-black mr-3"></div>
                      <svg 
                        className={`w-4 h-4 text-gray-500 transition-transform  ${isOpen ? 'rotate-180' : ''}`}
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth="2" 
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>

                  {isOpen && !fieldsDisabled && (
                    <div 
                      ref={dropdownRef}
                      className="absolute z-50 w-full mt-1 bg-[#FEF7DD] border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                    >
                      <div className="sticky top-0 bg-[#FEF7DD] p-2 border-b">
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Search countries..."
                            className="w-full p-2 pl-8 border border-gray-300 rounded-md focus:outline-none focus:ring-[#ffb400]/20"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                          />
                          <FaSearch className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        </div>
                      </div>
                      <div className="py-1">
                        {filteredCountries.map((country) => (
                          <div
                            key={country.code}
                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer flex items-center gap-2"
                            onClick={() => handleCountrySelect(country)}
                          >
                            <span className="text-xl">{country.flag}</span>
                            <span>{country.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  </div>
               </div>

                <div className="flex-1">
                <input 
                    type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                    placeholder='State/Province*'
                    disabled={fieldsDisabled}
                    className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD] disabled:opacity-70"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-row gap-4 items-center md:col-span-2 max-w-3xl">
                <div className="flex-1">
                  <input 
                    type="text"
                  name="postalCode"
                  value={formData.postalCode}
                  onChange={handleInputChange}
                    placeholder='Postal/Zip code*'
                    disabled={fieldsDisabled}
                    className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD] disabled:opacity-70"
                    required
                  />
                </div>

                <div className="flex-1">
                  <input 
                    type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                    placeholder='City'
                    disabled={fieldsDisabled}
                    className="w-full h-12 lg:h-14 p-3 lg:p-4 text-sm lg:text-base border border-black rounded-lg bg-[#FEF7DD] disabled:opacity-70"
                    required
                  />
                </div>
              </div>

            
          </div>
          <button
                type="submit"
                className="w-full md:w-full lg:w-full px-6 sm:px-8 py-3 sm:py-4 text-lg sm:text-2xl 
                bg-[#FFA500] text-[#FEF7DD] rounded-full font-bold 
                hover:bg-[#ffc133] hover:text-[#2c2c6c]
                active:translate-y-[1px] hover:translate-y-[-1px] 
                 shadow-[1px_1px_0_0_rgba(128,128,128,0.8)]
                sm:shadow-[2px_2px_0_0_rgba(128,128,128,0.8)]
                mx-auto sm:mx-0 tracking-wide"
              >
                Proceed to pay
              </button>
              </form>
            </div>
    </div>
  );
};

export default Paymentinformation;