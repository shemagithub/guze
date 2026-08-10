import { useEffect, useMemo, useState } from 'react';

/** Common dial codes — Rwanda first (Guze default). */
export const PHONE_COUNTRY_CODES = [
  { code: '250', iso: 'RW', label: 'Rwanda', flag: '🇷🇼' },
  { code: '1', iso: 'US', label: 'United States / Canada', flag: '🇺🇸' },
  { code: '254', iso: 'KE', label: 'Kenya', flag: '🇰🇪' },
  { code: '256', iso: 'UG', label: 'Uganda', flag: '🇺🇬' },
  { code: '255', iso: 'TZ', label: 'Tanzania', flag: '🇹🇿' },
  { code: '27', iso: 'ZA', label: 'South Africa', flag: '🇿🇦' },
  { code: '44', iso: 'GB', label: 'United Kingdom', flag: '🇬🇧' },
  { code: '33', iso: 'FR', label: 'France', flag: '🇫🇷' },
  { code: '49', iso: 'DE', label: 'Germany', flag: '🇩🇪' },
  { code: '971', iso: 'AE', label: 'UAE', flag: '🇦🇪' },
  { code: '91', iso: 'IN', label: 'India', flag: '🇮🇳' },
  { code: '86', iso: 'CN', label: 'China', flag: '🇨🇳' },
  { code: '61', iso: 'AU', label: 'Australia', flag: '🇦🇺' },
  { code: '234', iso: 'NG', label: 'Nigeria', flag: '🇳🇬' },
  { code: '233', iso: 'GH', label: 'Ghana', flag: '🇬🇭' },
];

const DEFAULT_DIAL = '250';

function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

/** Split a stored phone into dial code + national number. */
export function splitPhoneValue(raw, fallbackDial = DEFAULT_DIAL) {
  let digits = digitsOnly(raw);
  if (!digits) {
    return { dialCode: fallbackDial, nationalNumber: '' };
  }

  // Prefer longer dial codes first
  const sorted = [...PHONE_COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  for (const country of sorted) {
    if (digits.startsWith(country.code) && digits.length > country.code.length) {
      return {
        dialCode: country.code,
        nationalNumber: digits.slice(country.code.length),
      };
    }
  }

  // Rwanda local 07xxxxxxxx → dial 250 + 7xxxxxxxx
  if (digits.startsWith('0') && digits.length >= 9) {
    return {
      dialCode: fallbackDial === '250' ? '250' : fallbackDial,
      nationalNumber: digits.replace(/^0+/, ''),
    };
  }

  return { dialCode: fallbackDial, nationalNumber: digits };
}

/** Build stored phone value: +{dial}{national} */
export function joinPhoneValue(dialCode, nationalNumber) {
  const dial = digitsOnly(dialCode) || DEFAULT_DIAL;
  let national = digitsOnly(nationalNumber);
  // Drop leading 0 from national part (common local format)
  if (national.startsWith('0')) national = national.replace(/^0+/, '');
  if (!national) return '';
  return `+${dial}${national}`;
}

const variantClasses = {
  cream:
    'border border-black rounded-lg bg-[#FEF7DD] focus-within:ring-1 focus-within:ring-black/20',
  login:
    'border border-gray-300 rounded-xl bg-transparent focus-within:ring-2 focus-within:ring-[#FFA500]',
  contact:
    'border border-black rounded-xl bg-[#FEF7DD] shadow-[0_1px_2px_rgba(0,0,0,0.05),0_0_0_1px_rgba(0,0,0,0.1)] focus-within:ring-1 focus-within:ring-[#FEF7DD]',
  default:
    'border border-gray-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-[#3F4491]/30',
};

/**
 * Country dial-code select + national phone digits.
 * `value` / `onChange` use a single combined string like +250781234567.
 */
export default function PhoneInput({
  value = '',
  onChange,
  name = 'phone',
  id,
  placeholder = 'Phone number*',
  required = false,
  disabled = false,
  error = false,
  variant = 'cream',
  className = '',
  inputClassName = '',
  selectClassName = '',
}) {
  const parsed = useMemo(() => splitPhoneValue(value), [value]);
  const [dialCode, setDialCode] = useState(parsed.dialCode);
  const [nationalNumber, setNationalNumber] = useState(parsed.nationalNumber);

  useEffect(() => {
    const next = splitPhoneValue(value, dialCode);
    setDialCode(next.dialCode);
    setNationalNumber(next.nationalNumber);
    // Only re-sync when external value changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emit = (nextDial, nextNational) => {
    const combined = joinPhoneValue(nextDial, nextNational);
    onChange?.({
      target: {
        name,
        value: combined,
        dialCode: nextDial,
        nationalNumber: nextNational,
      },
    });
  };

  const handleDialChange = (e) => {
    const nextDial = e.target.value;
    setDialCode(nextDial);
    emit(nextDial, nationalNumber);
  };

  const handleNationalChange = (e) => {
    const nextNational = digitsOnly(e.target.value).slice(0, 15);
    setNationalNumber(nextNational);
    emit(dialCode, nextNational);
  };

  const shell = `${variantClasses[variant] || variantClasses.default} ${
    error ? '!border-red-400 focus-within:!ring-red-400' : ''
  } ${className}`;

  const selected = PHONE_COUNTRY_CODES.find((c) => c.code === dialCode);

  return (
    <div className={`flex w-full overflow-hidden ${shell}`}>
      <label className="sr-only" htmlFor={id ? `${id}-dial` : undefined}>
        Country code
      </label>
      <select
        id={id ? `${id}-dial` : undefined}
        value={dialCode}
        onChange={handleDialChange}
        disabled={disabled}
        aria-label="Country calling code"
        className={`shrink-0 border-0 border-r border-inherit bg-transparent pl-3 pr-2 py-3 text-sm font-medium text-gray-800 focus:outline-none disabled:opacity-50 ${selectClassName}`}
      >
        {PHONE_COUNTRY_CODES.map((country) => (
          <option key={`${country.iso}-${country.code}`} value={country.code}>
            {country.flag} +{country.code}
          </option>
        ))}
      </select>

      <div className="flex min-w-0 flex-1 items-center gap-1 px-3">
        <span className="shrink-0 text-sm text-gray-500" aria-hidden>
          +{dialCode}
        </span>
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          id={id}
          name={name}
          value={nationalNumber}
          onChange={handleNationalChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          aria-label={placeholder}
          title={selected ? `${selected.label} (+${selected.code})` : undefined}
          className={`min-w-0 flex-1 border-0 bg-transparent py-3 text-sm text-gray-800 placeholder-gray-500 focus:outline-none disabled:opacity-50 ${inputClassName}`}
        />
      </div>
    </div>
  );
}
