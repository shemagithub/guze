import { HiOutlineSearch } from "react-icons/hi";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export type GuzeSearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (e: React.FormEvent) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  /** e.g. w-full max-w-xl or w-60 */
  widthClass?: string;
};

/** Pill search bar: white capsule + black circular search button (reference UI). */
export const GuzeSearchField = ({
  value,
  onChange,
  onSubmit,
  placeholder = "Search...",
  className = "",
  inputClassName = "",
  widthClass = "w-full max-w-xl",
}: GuzeSearchFieldProps) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit?.(e);
  };

  return (
    <form
      className={`guze-search ${widthClass} ${className}`}
      onSubmit={handleSubmit}
      role="search"
    >
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`guze-search-input ${inputClassName}`}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      <button type="submit" className="guze-search-btn" aria-label="Search">
        <HiOutlineSearch className="text-lg" strokeWidth={2} />
      </button>
    </form>
  );
};

/** Header global search — navigates to /search */
const SearchInput = () => {
  const navigate = useNavigate();
  const [value, setValue] = useState("");

  const submit = () => {
    const q = (value || "").trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <GuzeSearchField
      value={value}
      onChange={setValue}
      onSubmit={submit}
      placeholder="Search..."
      widthClass="w-full max-w-[520px]"
    />
  );
};

export default SearchInput;
