import { AiOutlineExport } from "react-icons/ai";
import type { ExportFormat } from "../utils/exportFile";
import GuzePanelDropdown, { useGuzePanel } from "./panel/GuzePanelDropdown";

const FORMAT_OPTIONS: { id: ExportFormat; label: string }[] = [
  { id: "csv", label: "Export as CSV" },
  { id: "excel", label: "Export as Excel" },
  { id: "pdf", label: "Export as PDF" },
];

const ExportOptions = ({ onExport }: { onExport: (format: ExportFormat) => void }) => {
  const { close } = useGuzePanel();

  return (
    <ul className="guze-panel-export-list" role="listbox">
      {FORMAT_OPTIONS.map((opt) => (
        <li key={opt.id} role="option">
          <button
            type="button"
            className="guze-panel-export-item"
            onClick={() => {
              onExport(opt.id);
              close();
            }}
          >
            {opt.label}
          </button>
        </li>
      ))}
    </ul>
  );
};

type ExportDropdownProps = {
  onExport: (format: ExportFormat) => void;
  disabled?: boolean;
  className?: string;
};

const ExportDropdown = ({
  onExport,
  disabled = false,
  className = "",
}: ExportDropdownProps) => (
  <div className={className}>
    <GuzePanelDropdown
      title="Export"
      triggerIcon={<AiOutlineExport className="text-xl text-primary" />}
      triggerLabel="Export"
      footer={false}
      align="right"
      disabled={disabled}
    >
      <ExportOptions onExport={onExport} />
    </GuzePanelDropdown>
  </div>
);

export default ExportDropdown;
