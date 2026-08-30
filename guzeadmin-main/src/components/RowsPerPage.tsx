interface RowsPerPageProps {
  value?: number;
  onChange?: (value: number) => void;
  options?: number[];
  className?: string;
}

const DEFAULT_OPTIONS = [10, 20, 30, 50, 100];

const RowsPerPage = ({
  value = 10,
  onChange,
  options = DEFAULT_OPTIONS,
  className = '',
}: RowsPerPageProps) => {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newValue = parseInt(e.target.value, 10);
    onChange?.(newValue);
  };

  return (
    <label
      className={`inline-flex items-center gap-2 whitespace-nowrap text-sm text-primary ${className}`.trim()}
    >
      <span className="font-medium text-primary/70">
        <span className="sm:hidden">Rows</span>
        <span className="hidden sm:inline">Rows per page</span>
      </span>
      <select
        className="h-9 min-w-[4.25rem] cursor-pointer appearance-none rounded-full border border-primary/15 bg-secondary bg-[length:12px] bg-[right_0.75rem_center] bg-no-repeat px-3.5 pr-8 text-sm font-semibold text-primary outline-none transition-colors hover:border-primary/30 focus:border-primary/40 focus:ring-2 focus:ring-primary/15"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%232c2c6c'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E\")",
        }}
        name="rows"
        id="rows"
        value={value}
        onChange={handleChange}
        aria-label="Rows per page"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
};

export default RowsPerPage;
