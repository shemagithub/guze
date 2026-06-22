import { ReactNode } from "react";
import GuzeButton from "./GuzeButton";

const ThirdPartyAuthButton = ({ children }: { children: ReactNode }) => {
  return (
    <GuzeButton
      type="button"
      variant="secondary"
      className="min-w-[11rem] max-sm:min-w-[8rem]"
    >
      {children}
    </GuzeButton>
  );
};

export default ThirdPartyAuthButton;
