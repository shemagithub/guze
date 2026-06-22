import { Link } from "react-router-dom";
import { ButtonHTMLAttributes, ReactNode } from "react";

export type GuzeButtonVariant = "primary" | "secondary";
export type GuzeButtonSize = "sm" | "md";

export type GuzeButtonProps = {
  variant?: GuzeButtonVariant;
  size?: GuzeButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  to?: string;
  children: ReactNode;
  className?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

const GuzeButton = ({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  to,
  children,
  className = "",
  disabled,
  type = "button",
  ...rest
}: GuzeButtonProps) => {
  const classes = [
    "guze-btn",
    variant === "primary" ? "guze-btn-primary" : "guze-btn-secondary",
    size === "sm" ? "guze-btn-sm" : "guze-btn-md",
    loading ? "guze-btn-loading" : "",
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const isDisabled = disabled || loading;

  const content = (
    <>
      {loading && <span className="guze-btn-spinner" aria-hidden />}
      <span>{children}</span>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={classes}
        aria-disabled={isDisabled}
        onClick={(e) => {
          if (isDisabled) e.preventDefault();
        }}
      >
        {content}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={isDisabled} {...rest}>
      {content}
    </button>
  );
};

export default GuzeButton;
