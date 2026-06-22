// *********************
// Role of the component: Simple input component that displays the input field
// Name of the component: SimpleInput.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 1.0
// Component call: <InputWithLabel label="Confirm password"><SimpleInput type="password" placeholder="Enter a confirm password..." /></InputWithLabel>
// Input parameters: roles: no input parameters
// Output: SimpleInput component that displays the input field
// *********************

interface SimpleInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  placeholder?: string;
  type?: string;
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const SimpleInput: React.FC<SimpleInputProps> = (props) => {
  return (
    <input
      {...props}
      className={`dark:bg-primary-dark bg-white dark:text-secondary text-primary w-full h-10 indent-2 outline-none border-primary/30 border dark:focus:border-accent focus:border-primary dark:hover:border-accent/70 hover:border-primary/50 font-sans ${props.className}`}
    />
  );
};
export default SimpleInput;
