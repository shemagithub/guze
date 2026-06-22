import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";
import { HiOutlineXMark } from "react-icons/hi2";

type GuzePanelContextValue = { close: () => void };

const GuzePanelContext = createContext<GuzePanelContextValue | null>(null);

export const useGuzePanel = () => {
  const ctx = useContext(GuzePanelContext);
  if (!ctx) throw new Error("useGuzePanel must be used within GuzePanelDropdown");
  return ctx;
};

export type GuzePanelSection = {
  id: string;
  title: string;
  onReset?: () => void;
  children: ReactNode;
};

export type GuzePanelDropdownProps = {
  title: string;
  triggerIcon: ReactNode;
  triggerLabel: string;
  sections?: GuzePanelSection[];
  children?: ReactNode;
  footer?: boolean;
  onApply?: () => void;
  onResetAll?: () => void;
  applyLabel?: string;
  align?: "left" | "right";
  panelClassName?: string;
  active?: boolean;
  disabled?: boolean;
};

const GuzePanelDropdown = ({
  title,
  triggerIcon,
  triggerLabel,
  sections,
  children,
  footer = true,
  onApply,
  onResetAll,
  applyLabel = "Apply Now",
  align = "left",
  panelClassName = "",
  active = false,
  disabled = false,
}: GuzePanelDropdownProps) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleApply = () => {
    onApply?.();
    setOpen(false);
  };

  const handleResetAll = () => {
    onResetAll?.();
  };

  const close = () => setOpen(false);
  const panelCtx = useMemo(() => ({ close }), []);

  return (
    <GuzePanelContext.Provider value={panelCtx}>
    <div
      ref={rootRef}
      className={`guze-panel relative inline-block ${align === "right" ? "guze-panel--align-right" : ""}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`guze-panel-trigger ${open ? "guze-panel-trigger--open" : ""} ${active ? "guze-panel-trigger--active" : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={triggerLabel}
        title={triggerLabel}
      >
        {triggerIcon}
      </button>

      {open && (
        <div
          className={`guze-panel-menu ${panelClassName}`}
          role="dialog"
          aria-label={title}
        >
          <div className="guze-panel-accent" aria-hidden />

          <div className="guze-panel-header">
            <div className="guze-panel-header-title">
              <span className="guze-panel-header-icon">{triggerIcon}</span>
              <span>{title}</span>
            </div>
            <button
              type="button"
              className="guze-panel-close"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <HiOutlineXMark className="text-lg" />
            </button>
          </div>

          <div className="guze-panel-body">
            {sections?.map((section) => (
              <div key={section.id} className="guze-panel-section">
                <div className="guze-panel-section-head">
                  <span className="guze-panel-section-title">{section.title}</span>
                  {section.onReset && (
                    <button
                      type="button"
                      className="guze-panel-section-reset"
                      onClick={section.onReset}
                    >
                      Reset
                    </button>
                  )}
                </div>
                {section.children}
              </div>
            ))}
            {children}
          </div>

          {footer && (onApply || onResetAll) && (
            <div className="guze-panel-footer">
              {onResetAll && (
                <button type="button" className="guze-panel-btn-reset" onClick={handleResetAll}>
                  Reset
                </button>
              )}
              {onApply && (
                <button type="button" className="guze-panel-btn-apply" onClick={handleApply}>
                  {applyLabel}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
    </GuzePanelContext.Provider>
  );
};

export default GuzePanelDropdown;
