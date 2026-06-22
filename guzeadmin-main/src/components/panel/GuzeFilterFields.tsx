import { ReactNode } from "react";
import { HiOutlineMagnifyingGlass } from "react-icons/hi2";

type FieldProps = {
  label?: string;
  className?: string;
};

export const PanelSelect = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  className = "",
}: FieldProps & {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) => (
  <div className={className}>
    {label && <span className="guze-panel-field-label">{label}</span>}
    <div className="guze-panel-select-wrap">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="guze-panel-select"
      >
        {placeholder && (
          <option value="">{placeholder}</option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  </div>
);

export const PanelDateInput = ({
  label,
  value,
  onChange,
  className = "",
}: FieldProps & {
  value: string;
  onChange: (v: string) => void;
}) => (
  <div className={className}>
    {label && <span className="guze-panel-field-label">{label}</span>}
    <input
      type="date"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="guze-panel-input"
    />
  </div>
);

export const PanelDateRange = ({
  from,
  to,
  onFromChange,
  onToChange,
  className = "",
}: {
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  className?: string;
}) => (
  <div className={`guze-panel-date-range ${className}`}>
    <PanelDateInput label="From" value={from} onChange={onFromChange} />
    <PanelDateInput label="To" value={to} onChange={onToChange} />
  </div>
);

export const PanelNumberRange = ({
  minLabel = "Min",
  maxLabel = "Max",
  min,
  max,
  onMinChange,
  onMaxChange,
  minPlaceholder = "0",
  maxPlaceholder = "10000",
  className = "",
}: {
  minLabel?: string;
  maxLabel?: string;
  min: number;
  max: number;
  onMinChange: (v: number) => void;
  onMaxChange: (v: number) => void;
  minPlaceholder?: string;
  maxPlaceholder?: string;
  className?: string;
}) => (
  <div className={`guze-panel-date-range ${className}`}>
    <div>
      <span className="guze-panel-field-label">{minLabel}</span>
      <input
        type="number"
        value={min}
        onChange={(e) => onMinChange(Number(e.target.value))}
        placeholder={minPlaceholder}
        className="guze-panel-input"
        min={0}
      />
    </div>
    <div>
      <span className="guze-panel-field-label">{maxLabel}</span>
      <input
        type="number"
        value={max}
        onChange={(e) => onMaxChange(Number(e.target.value))}
        placeholder={maxPlaceholder}
        className="guze-panel-input"
        min={0}
      />
    </div>
  </div>
);

export const PanelSearch = ({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) => (
  <div className={`guze-panel-search ${className}`}>
    <HiOutlineMagnifyingGlass className="guze-panel-search-icon" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="guze-panel-search-input"
    />
  </div>
);

export const PanelCheckbox = ({
  label,
  checked,
  onChange,
  className = "",
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
}) => (
  <label className={`guze-panel-checkbox ${className}`}>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="guze-panel-checkbox-input"
    />
    <span>{label}</span>
  </label>
);

export const PanelRadioGroup = ({
  name,
  options,
  value,
  onChange,
  className = "",
}: {
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) => (
  <ul className={`guze-panel-radio-list ${className}`} role="radiogroup" aria-label={name}>
    {options.map((opt) => {
      const selected = value === opt.value;
      return (
        <li key={opt.value}>
          <label className={`guze-panel-radio ${selected ? "is-selected" : ""}`}>
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={selected}
              onChange={() => onChange(opt.value)}
              className="guze-panel-radio-input"
            />
            <span className="guze-panel-radio-dot" aria-hidden />
            <span className="guze-panel-radio-label">{opt.label}</span>
          </label>
        </li>
      );
    })}
  </ul>
);

export const PanelStatusOption = ({
  label,
  dotClass,
}: {
  label: string;
  dotClass?: string;
}) => (
  <span className="flex items-center gap-2">
    <span className={`h-2 w-2 rounded-full ${dotClass ?? "bg-gray-400"}`} />
    {label}
  </span>
);

export type { ReactNode };
