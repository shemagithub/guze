import { ReactNode } from "react";
import { HiOutlineFunnel } from "react-icons/hi2";
import GuzePanelDropdown, { GuzePanelSection } from "./panel/GuzePanelDropdown";

export type { GuzePanelSection };

type GuzeFilterPanelProps = {
  sections: GuzePanelSection[];
  onApply: () => void;
  onResetAll: () => void;
  active?: boolean;
  disabled?: boolean;
  align?: "left" | "right";
  applyLabel?: string;
  children?: ReactNode;
};

const GuzeFilterPanel = ({
  sections,
  onApply,
  onResetAll,
  active = false,
  disabled = false,
  align = "left",
  applyLabel = "Apply Now",
  children,
}: GuzeFilterPanelProps) => (
  <GuzePanelDropdown
    title="Filter"
    triggerIcon={<HiOutlineFunnel className="text-xl text-primary" />}
    triggerLabel="Filter"
    sections={sections}
    footer
    onApply={onApply}
    onResetAll={onResetAll}
    applyLabel={applyLabel}
    active={active}
    disabled={disabled}
    align={align}
  >
    {children}
  </GuzePanelDropdown>
);

export default GuzeFilterPanel;
