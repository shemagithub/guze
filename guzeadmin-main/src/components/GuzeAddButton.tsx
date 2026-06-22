import { Link } from "react-router-dom";
import { HiPlus } from "react-icons/hi2";
import { ButtonHTMLAttributes } from "react";

export type GuzeAddButtonSize = "sm" | "md" | "lg";

export type GuzeAddButtonProps = {
  label: string;
  to?: string;
  size?: GuzeAddButtonSize;
  fixed?: boolean;
  className?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

const sizeClass: Record<GuzeAddButtonSize, string> = {
  sm: "guze-add-btn-sm",
  md: "guze-add-btn-md",
  lg: "guze-add-btn-lg",
};

const iconClass: Record<GuzeAddButtonSize, string> = {
  sm: "text-xl",
  md: "text-2xl",
  lg: "text-3xl",
};

const GuzeAddButton = ({
  label,
  to,
  size = "md",
  fixed = false,
  className = "",
  disabled,
  type = "button",
  ...rest
}: GuzeAddButtonProps) => {
  const classes = [
    "guze-add-btn",
    sizeClass[size],
    fixed ? "guze-add-btn--fixed" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const icon = <HiPlus className={iconClass[size]} strokeWidth={2} aria-hidden />;

  if (to) {
    return (
      <Link
        to={to}
        className={classes}
        title={label}
        aria-label={label}
        aria-disabled={disabled}
        onClick={(e) => {
          if (disabled) e.preventDefault();
        }}
      >
        {icon}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      title={label}
      aria-label={label}
      disabled={disabled}
      {...rest}
    >
      {icon}
    </button>
  );
};

export default GuzeAddButton;
