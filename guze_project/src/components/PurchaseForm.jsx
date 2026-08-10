import { useState } from 'react';
import PropTypes from 'prop-types';
import { formatFrw } from '~components/CurrencySelector';
import PhoneInput from '~components/PhoneInput';

const PurchaseForm = ({ artwork, onSubmit }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    addressLine2: '',
    country: '',
    state: '',
    city: '',
    postalCode: '',
    shippingSameAsBilling: true,
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-2xl font-bold">Purchase {artwork.title}</h2>
      <p className="text-xl text-[#ffb400]">Total: {formatFrw(artwork.price)}</p>

      <h3 className="text-xl font-bold">Contact Information</h3>
      <div className="grid grid-cols-2 gap-4">
        <input
          type="text"
          name="firstName"
          placeholder="First name*"
          value={formData.firstName}
          onChange={handleInputChange}
          className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
            focus:outline-none focus:border-[#ffb400]"
          required
        />
        <input
          type="text"
          name="lastName"
          placeholder="Last name*"
          value={formData.lastName}
          onChange={handleInputChange}
          className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
            focus:outline-none focus:border-[#ffb400]"
          required
        />
      </div>

      <input
        type="email"
        name="email"
        placeholder="Email*"
        value={formData.email}
        onChange={handleInputChange}
        className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
          focus:outline-none focus:border-[#ffb400]"
        required
      />

      <PhoneInput
        name="phone"
        placeholder="Phone*"
        value={formData.phone}
        onChange={handleInputChange}
        required
        variant="cream"
        className="h-12 border-gray-300"
        inputClassName="h-12 py-0"
        selectClassName="h-12 py-0"
      />

      <h3 className="text-xl font-bold">Billing Address</h3>
      <input
        type="text"
        name="address"
        placeholder="Street Address*"
        value={formData.address}
        onChange={handleInputChange}
        className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
          focus:outline-none focus:border-[#ffb400]"
        required
      />

      <input
        type="text"
        name="addressLine2"
        placeholder="Street Address Line 2 (Optional)"
        value={formData.addressLine2}
        onChange={handleInputChange}
        className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
          focus:outline-none focus:border-[#ffb400]"
      />

      <div className="grid grid-cols-2 gap-4">
        <select
          name="country"
          value={formData.country}
          onChange={handleInputChange}
          className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
            focus:outline-none focus:border-[#ffb400]"
          required
        >
          <option value="">Select country</option>
          <option value="CA">Canada</option>
          <option value="US">United States</option>
        </select>

        <input
          type="text"
          name="state"
          placeholder="State/Province*"
          value={formData.state}
          onChange={handleInputChange}
          className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
            focus:outline-none focus:border-[#ffb400]"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <input
          type="text"
          name="postalCode"
          placeholder="Postal/Zip code*"
          value={formData.postalCode}
          onChange={handleInputChange}
          className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
            focus:outline-none focus:border-[#ffb400]"
          required
        />

        <input
          type="text"
          name="city"
          placeholder="City*"
          value={formData.city}
          onChange={handleInputChange}
          className="w-full h-12 px-4 border border-gray-300 rounded-lg bg-[#FEF7DD]
            focus:outline-none focus:border-[#ffb400]"
          required
        />
      </div>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="shippingSameAsBilling"
          checked={formData.shippingSameAsBilling}
          onChange={(e) => setFormData(prev => ({
            ...prev,
            shippingSameAsBilling: e.target.checked
          }))}
          className="w-4 h-4 text-[#ffb400] border-gray-300 rounded
            focus:ring-[#ffb400]"
        />
        <span className="text-gray-700">Shipping address same as billing address</span>
      </label>

      <button
        type="submit"
        className="w-full h-12 bg-[#ffb400] text-white font-bold rounded-full
          hover:bg-[#ffc133] transition-all duration-200"
      >
        Proceed to pay
      </button>
    </form>
  );
};

PurchaseForm.propTypes = {
  artwork: PropTypes.shape({
    title: PropTypes.string.isRequired,
    price: PropTypes.number.isRequired,
  }).isRequired,
  onSubmit: PropTypes.func.isRequired,
};

export default PurchaseForm; 