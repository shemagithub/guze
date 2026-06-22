// *********************
// Role of the component: Text area input component that displays the text area input field
// Name of the component: TextAreaInput.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 1.0
// Component call: <InputWithLabel label="Category description"><TextAreaInput placeholder="Enter a category description..." rows={4} cols={50} /></InputWithLabel>
// Input parameters: { rows?: number; cols?: number; placeholder?: string; value?: string; onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; }
// Output: TextAreaInput component that displays the text area input field
// *********************

interface TextAreaProps extends React.InputHTMLAttributes<HTMLTextAreaElement> {
  rows?: number;
  cols?: number;
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
}

const TextAreaInput: React.FC<TextAreaProps> = (props) => {
  return (
    <textarea
      {...props}
      className="dark:bg-primary-dark bg-white dark:text-secondary text-primary w-full h-40 indent-2 outline-none border-primary/30 border dark:focus:border-accent focus:border-primary dark:hover:border-accent/70 hover:border-primary/50 py-2 font-sans"
    ></textarea>
  );
};
export default TextAreaInput;
