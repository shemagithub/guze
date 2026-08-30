import { useEffect, useRef, useState, type ReactNode } from 'react';
import { nanoid } from 'nanoid';
import {
  HiCheck,
  HiOutlineLink,
  HiOutlineListBullet,
  HiOutlinePaperClip,
  HiOutlinePhoto,
  HiOutlineTrash,
  HiOutlineXMark,
} from 'react-icons/hi2';

export type ComposeAttachment = {
  id: string;
  filename: string;
  contentType: string;
  content: string;
  cid?: string;
  inline?: boolean;
  size: number;
};

type EmailComposeEditorProps = {
  html: string;
  onChange: (html: string) => void;
  attachments: ComposeAttachment[];
  onAttachmentsChange: (attachments: ComposeAttachment[]) => void;
  includeSignature: boolean;
  onIncludeSignatureChange: (value: boolean) => void;
  signatureHtml?: string;
  onEditSignature: () => void;
  minHeightClass?: string;
  footerActions?: ReactNode;
  onDiscard?: () => void;
};

const MAX_FILE_BYTES = 10 * 1024 * 1024;

const TEXT_COLORS = [
  { label: 'Default', value: '#1f2937' },
  { label: 'Primary', value: '#2c2c6c' },
  { label: 'Red', value: '#dc2626' },
  { label: 'Orange', value: '#ea580c' },
  { label: 'Amber', value: '#d97706' },
  { label: 'Green', value: '#16a34a' },
  { label: 'Teal', value: '#0d9488' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Purple', value: '#7c3aed' },
];

const BG_COLORS = [
  { label: 'None', value: 'transparent' },
  { label: 'Soft primary', value: '#e8e8f4' },
  { label: 'Soft red', value: '#fee2e2' },
  { label: 'Soft orange', value: '#ffedd5' },
  { label: 'Soft amber', value: '#fef3c7' },
  { label: 'Soft green', value: '#dcfce7' },
  { label: 'Soft teal', value: '#ccfbf1' },
  { label: 'Soft blue', value: '#dbeafe' },
  { label: 'Soft purple', value: '#ede9fe' },
];

async function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

const ToolBtn = ({
  onClick,
  title,
  children,
  active = false,
}: {
  onClick: () => void;
  title: string;
  children: ReactNode;
  active?: boolean;
}) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm transition-colors ${
      active
        ? 'bg-primary/10 text-primary'
        : 'text-gray-600 hover:bg-primary/5 hover:text-primary'
    }`}
  >
    {children}
  </button>
);

const EmailComposeEditor = ({
  html,
  onChange,
  attachments,
  onAttachmentsChange,
  includeSignature,
  onIncludeSignatureChange,
  onEditSignature,
  minHeightClass = 'min-h-[220px]',
  footerActions,
  onDiscard,
}: EmailComposeEditorProps) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const colorMenuRef = useRef<HTMLDivElement | null>(null);
  const isSyncingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [showColors, setShowColors] = useState(false);
  const [textColor, setTextColor] = useState('#1f2937');
  const [bgColor, setBgColor] = useState('transparent');

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncFromEditor();
  };

  const syncFromEditor = () => {
    const el = editorRef.current;
    if (!el || isSyncingRef.current) return;
    onChange(el.innerHTML);
  };

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;

    let displayHtml = html || '<p><br/></p>';
    for (const att of attachments.filter((item) => item.inline && item.cid && item.content)) {
      const escapedCid = att.cid!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const dataUrl = `data:${att.contentType};base64,${att.content}`;
      displayHtml = displayHtml.replace(
        new RegExp(`src=["']cid:${escapedCid}["']`, 'gi'),
        `src="${dataUrl}" data-inline-cid="${att.cid}"`
      );
    }

    if (displayHtml !== el.innerHTML) {
      isSyncingRef.current = true;
      el.innerHTML = displayHtml;
      setTimeout(() => {
        isSyncingRef.current = false;
      }, 0);
    }
  }, [html, attachments]);

  useEffect(() => {
    if (!showColors) return;
    const onDocClick = (event: MouseEvent) => {
      if (!colorMenuRef.current?.contains(event.target as Node)) {
        setShowColors(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showColors]);

  const totalAttachmentSize = attachments.reduce((sum, file) => sum + file.size, 0);

  const addFiles = async (files: FileList | null, inline = false) => {
    if (!files?.length) return;
    setError(null);

    const next = [...attachments];
    let runningSize = totalAttachmentSize;

    for (const file of Array.from(files)) {
      if (runningSize + file.size > MAX_FILE_BYTES) {
        setError('Total attachments cannot exceed 10 MB');
        break;
      }

      const content = await readFileAsBase64(file);
      const cid = inline ? `img-${nanoid(8)}@guze` : undefined;

      next.push({
        id: nanoid(),
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        content,
        cid,
        inline,
        size: file.size,
      });

      if (inline && cid) {
        const dataUrl = `data:${file.type || 'image/png'};base64,${content}`;
        const safeName = file.name.replace(/"/g, '');
        exec(
          'insertHTML',
          `<img src="${dataUrl}" data-inline-cid="${cid}" alt="${safeName}" style="max-width:100%;height:auto;border-radius:8px;margin:8px 0;" />`
        );
      }

      runningSize += file.size;
    }

    onAttachmentsChange(next);
  };

  const insertLink = () => {
    const url = window.prompt('Enter link URL (https://...)');
    if (!url?.trim()) return;
    const label = window.prompt('Link text (optional)', url.trim()) || url.trim();
    const safeUrl = url.trim().replace(/"/g, '&quot;');
    const safeLabel = label.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    exec(
      'insertHTML',
      `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#2c2c6c;text-decoration:underline;">${safeLabel}</a>`
    );
  };

  const applyTextColor = (color: string) => {
    setTextColor(color);
    exec('foreColor', color);
  };

  const applyBgColor = (color: string) => {
    setBgColor(color);
    if (color === 'transparent') {
      exec('removeFormat');
      return;
    }
    exec('hiliteColor', color);
  };

  const removeAttachment = (id: string) => {
    onAttachmentsChange(attachments.filter((file) => file.id !== id));
  };

  const fileAttachments = attachments.filter((file) => !file.inline);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={syncFromEditor}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData('text/plain');
          document.execCommand('insertText', false, text);
          syncFromEditor();
        }}
        className={`${minHeightClass} flex-1 overflow-y-auto px-5 py-4 text-[15px] leading-7 text-gray-800 outline-none empty:before:pointer-events-none empty:before:text-gray-300 empty:before:content-['Write_your_message…'] [&_a]:text-primary [&_a]:underline [&_img]:max-w-full [&_img]:rounded-lg`}
        style={{ fontFamily: 'Poppins, Arial, sans-serif' }}
      />

      {(fileAttachments.length > 0 || error) && (
        <div className="border-t border-gray-100 bg-[#fafafc] px-4 py-3">
          {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
          {fileAttachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {fileAttachments.map((file) => (
                <span
                  key={file.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 shadow-sm"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <HiOutlinePaperClip className="text-sm" />
                  </span>
                  <span className="max-w-[140px] truncate font-medium">{file.filename}</span>
                  <span className="text-gray-400">({formatBytes(file.size)})</span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(file.id)}
                    className="rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                    aria-label={`Remove ${file.filename}`}
                  >
                    <HiOutlineXMark />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Formatting toolbar */}
      <div className="relative border-t border-gray-100 px-2 py-1.5">
        {showColors && (
          <div
            ref={colorMenuRef}
            className="absolute bottom-[calc(100%+0.5rem)] left-2 z-20 w-[min(100%,20rem)] rounded-2xl border border-primary/10 bg-white p-3 shadow-[0_16px_40px_rgba(44,44,108,0.16)]"
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Text
            </p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {TEXT_COLORS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  title={color.label}
                  onClick={() => applyTextColor(color.value)}
                  className="relative flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-xs font-bold"
                  style={{ color: color.value }}
                >
                  A
                  {textColor === color.value ? (
                    <HiCheck className="absolute -right-0.5 -top-0.5 rounded-full bg-primary text-[10px] text-white" />
                  ) : null}
                </button>
              ))}
            </div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Background
            </p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {BG_COLORS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  title={color.label}
                  onClick={() => applyBgColor(color.value)}
                  className="relative flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-[10px] font-bold text-gray-500"
                  style={{
                    background:
                      color.value === 'transparent'
                        ? 'linear-gradient(135deg,#fff 45%,#e5e7eb 45%,#e5e7eb 55%,#fff 55%)'
                        : color.value,
                  }}
                >
                  {color.value === 'transparent' ? '' : 'A'}
                  {bgColor === color.value ? (
                    <HiCheck className="absolute -right-0.5 -top-0.5 rounded-full bg-primary text-[10px] text-white" />
                  ) : null}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                applyTextColor('#1f2937');
                applyBgColor('transparent');
                exec('removeFormat');
                setShowColors(false);
              }}
              className="w-full rounded-xl border border-gray-200 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              Remove all coloring
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-0.5">
          <ToolBtn title="Bold" onClick={() => exec('bold')}>
            <span className="text-xs font-bold">B</span>
          </ToolBtn>
          <ToolBtn title="Italic" onClick={() => exec('italic')}>
            <span className="text-xs italic">I</span>
          </ToolBtn>
          <ToolBtn title="Underline" onClick={() => exec('underline')}>
            <span className="text-xs underline">U</span>
          </ToolBtn>
          <ToolBtn title="Strikethrough" onClick={() => exec('strikeThrough')}>
            <span className="text-xs line-through">S</span>
          </ToolBtn>

          <span className="mx-1 h-4 w-px bg-gray-200" />

          <ToolBtn title="Text & highlight color" active={showColors} onClick={() => setShowColors((v) => !v)}>
            <span className="relative text-xs font-bold">
              A
              <span
                className="absolute -bottom-0.5 left-0 right-0 h-0.5 rounded-full"
                style={{ background: textColor }}
              />
            </span>
          </ToolBtn>
          <ToolBtn title="Bulleted list" onClick={() => exec('insertUnorderedList')}>
            <HiOutlineListBullet className="text-base" />
          </ToolBtn>
          <ToolBtn title="Numbered list" onClick={() => exec('insertOrderedList')}>
            <span className="text-[10px] font-semibold">1.</span>
          </ToolBtn>
          <ToolBtn title="Quote" onClick={() => exec('formatBlock', 'blockquote')}>
            <span className="text-sm leading-none">”</span>
          </ToolBtn>
          <ToolBtn title="Insert link" onClick={insertLink}>
            <HiOutlineLink className="text-[15px]" />
          </ToolBtn>
          <ToolBtn title="Clear formatting" onClick={() => exec('removeFormat')}>
            <span className="text-[10px] font-semibold">Tx</span>
          </ToolBtn>
        </div>
      </div>

      {/* Action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-2 py-2">
        <div className="flex flex-wrap items-center gap-0.5">
          {onDiscard ? (
            <ToolBtn title="Discard" onClick={onDiscard}>
              <HiOutlineTrash className="text-base text-red-500" />
            </ToolBtn>
          ) : null}
          <ToolBtn title="Attach file" onClick={() => fileInputRef.current?.click()}>
            <HiOutlinePaperClip className="text-base" />
          </ToolBtn>
          <ToolBtn title="Insert image" onClick={() => imageInputRef.current?.click()}>
            <HiOutlinePhoto className="text-base" />
          </ToolBtn>
          <ToolBtn title="Insert link" onClick={insertLink}>
            <HiOutlineLink className="text-base" />
          </ToolBtn>

          <span className="mx-1 h-4 w-px bg-gray-200" />

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-primary/5 hover:text-primary">
            <input
              type="checkbox"
              checked={includeSignature}
              onChange={(e) => onIncludeSignatureChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary/30"
            />
            Signature
          </label>
          <button
            type="button"
            onClick={onEditSignature}
            className="rounded-lg px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
          >
            Edit
          </button>
        </div>

        {footerActions ? <div className="flex items-center gap-2">{footerActions}</div> : null}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          void addFiles(e.target.files, false);
          e.target.value = '';
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void addFiles(e.target.files, true);
          e.target.value = '';
        }}
      />
    </div>
  );
};

export default EmailComposeEditor;
