import { ReactNode } from "react";
import GuzeButton from "./GuzeButton";

const WhiteButton = ({
  link,
  text,
  children,
  variant = "primary" as const,
  fullWidth = true,
  size = "md" as const,
}: {
  link: string;
  text: string;
  width?: string;
  py?: string;
  textSize?: string;
  children?: ReactNode;
  variant?: "primary" | "secondary";
  fullWidth?: boolean;
  size?: "sm" | "md";
}) => {
  return (
    <GuzeButton to={link} variant={variant} size={size} fullWidth={fullWidth}>
      {children}
      {text}
    </GuzeButton>
  );
};

export default WhiteButton;
