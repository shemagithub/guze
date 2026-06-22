import { useEffect, useRef, useState } from "react";

const RichTextEditor = ({ value, onChange, placeholder = '' }: { value: string; onChange: (html: string) => void; placeholder?: string }) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const isSyncingRef = useRef(false);
  const [textColor, setTextColor] = useState<string>("#000000");
  const [fontSize, setFontSize] = useState<string>('3');

  const placeCaretAtEnd = (el: HTMLElement) => {
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch {}
  };

  const ensureLTR = () => {
    const el = editorRef.current;
    if (!el) return;
    el.setAttribute('dir', 'ltr');
    el.style.direction = 'ltr';
    el.style.textAlign = 'left';
    (el.style as any).unicodeBidi = 'plaintext';
  };

  const sanitizeBidi = (text: string) => text.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\u061C]/g, '');

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const data = e.clipboardData.getData('text/plain');
    const clean = sanitizeBidi(data);
    document.execCommand('insertText', false, clean);
    const el = editorRef.current;
    if (el) placeCaretAtEnd(el);
  };

  const exec = (command: string, valueArg?: string) => {
    document.execCommand(command, false, valueArg);
    ensureLTR();
    const el = editorRef.current;
    if (el) placeCaretAtEnd(el);
  };

  useEffect(() => {
    ensureLTR();
    const el = editorRef.current;
    if (!el) return;
    if (value !== el.innerHTML) {
      isSyncingRef.current = true;
      el.innerHTML = value || (placeholder ? `<p class="text-gray-400">${placeholder}</p>` : '');
      placeCaretAtEnd(el);
      setTimeout(() => { isSyncingRef.current = false; }, 0);
    }
  }, [value, placeholder]);

  return (
    <div className="w-full" dir="ltr">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <button type="button" onClick={() => exec('bold')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">B</button>
        <button type="button" onClick={() => exec('italic')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white"><em>I</em></button>
        <button type="button" onClick={() => exec('underline')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white"><u>U</u></button>
        <button type="button" onClick={() => exec('insertUnorderedList')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">• List</button>
        <button type="button" onClick={() => exec('insertOrderedList')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">1. List</button>
        <button type="button" onClick={() => exec('formatBlock', 'H2')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">H2</button>
        <button type="button" onClick={() => exec('formatBlock', 'H3')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">H3</button>
        <button type="button" onClick={() => exec('removeFormat')} className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white">Clear</button>
        <div className="h-5 w-px bg-gray-300 dark:bg-gray-600 mx-1" />
        <label className="text-xs text-gray-600 dark:text-gray-300">Color</label>
        <input
          type="color"
          value={textColor}
          onChange={(e) => {
            const val = e.target.value;
            setTextColor(val);
            exec('foreColor', val);
          }}
          className="w-8 h-8 p-0 border border-primary/30 dark:border-secondary/30 rounded"
          aria-label="Text color"
        />
        <div className="h-5 w-px bg-gray-300 dark:bg-gray-600 mx-1" />
        <label className="text-xs text-gray-600 dark:text-gray-300">Size</label>
        <select
          value={fontSize}
          onChange={(e) => {
            const val = e.target.value;
            setFontSize(val);
            exec('fontSize', val);
          }}
          className="px-2 py-1 text-sm rounded bg-gray-200 dark:bg-gray-700 dark:text-white"
          aria-label="Font size"
        >
          <option value="2">Small</option>
          <option value="3">Normal</option>
          <option value="4">Large</option>
          <option value="5">X-Large</option>
          <option value="6">XX-Large</option>
          <option value="7">Huge</option>
        </select>
      </div>
      <div
        ref={editorRef}
        className="w-full min-h-[180px] max-h:[520px] overflow-y-auto px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white prose prose-sm dark:prose-invert text-left"
        contentEditable
        dir="ltr"
        style={{ direction: 'ltr', textAlign: 'left', unicodeBidi: 'plaintext' as any }}
        suppressContentEditableWarning
        spellCheck={false}
        onPaste={handlePaste}
        onInput={(e) => {
          if (isSyncingRef.current) return;
          ensureLTR();
          const html = (e.target as HTMLDivElement).innerHTML;
          onChange(html);
        }}
      />
    </div>
  );
};

export default RichTextEditor;
