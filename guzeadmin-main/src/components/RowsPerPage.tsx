// *********************
// Role of the component: Rows per page component that displays the number of rows per page
// Name of the component: RowsPerPage.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 1.0
// Component call: <RowsPerPage />
// Input parameters: no input parameters
// Output: RowsPerPage component that displays the number of rows per page
// *********************

interface RowsPerPageProps {
  value?: number;
  onChange?: (value: number) => void;
}

const RowsPerPage: React.FC<RowsPerPageProps> = ({ value = 10, onChange }) => {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newValue = parseInt(e.target.value);
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div className="flex gap-2 items-center">
      <p className="dark:text-secondary text-primary text-lg font-normal">Rows per page:</p>
      <select
        className="w-24 h-8 dark:bg-primary-dark bg-secondary border border-gray-600 dark:text-secondary text-primary outline-0 pl-3 pr-8 cursor-pointer hover:border-gray-500"
        name="rows"
        id="rows"
        value={value}
        onChange={handleChange}
      >
        <option value="10">10</option>
        <option value="20">20</option>
        <option value="30">30</option>
        <option value="50">50</option>
        <option value="100">100</option>
      </select>
    </div>
  );
};
export default RowsPerPage;
