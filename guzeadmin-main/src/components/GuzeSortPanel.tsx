import { HiOutlineBarsArrowDown } from "react-icons/hi2";
import GuzePanelDropdown, { GuzePanelSection } from "./panel/GuzePanelDropdown";

export type GuzeSortSection = GuzePanelSection;

type GuzeSortPanelProps = {
  sections: GuzeSortSection[];
  onApply: () => void;
  onResetAll: () => void;
  active?: boolean;
  disabled?: boolean;
  align?: "left" | "right";
};

const GuzeSortPanel = ({
  sections,
  onApply,
  onResetAll,
  active = false,
  disabled = false,
  align = "right",
}: GuzeSortPanelProps) => (
  <GuzePanelDropdown
    title="Sort"
    triggerIcon={<HiOutlineBarsArrowDown className="text-xl text-primary" />}
    triggerLabel="Sort"
    sections={sections}
    footer
    onApply={onApply}
    onResetAll={onResetAll}
    active={active}
    disabled={disabled}
    align={align}
  />
);

export default GuzeSortPanel;
