import { useEffect, useId, useRef, useState } from "react";
import { HiOutlineTrash, HiOutlineArrowUpTray } from "react-icons/hi2";

type Props = {
  onFileSelected?: (file: File | null) => void;
  /** Existing image URL when editing a user */
  initialPreviewUrl?: string | null;
  accept?: string;
  maxSizeMb?: number;
};

const ImageUpload = ({
  onFileSelected,
  initialPreviewUrl = null,
  accept = "image/svg+xml,image/png,image/jpeg,image/gif,image/webp",
  maxSizeMb = 5,
}: Props) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialPreviewUrl || null);
  const [fileName, setFileName] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!objectUrlRef.current) {
      setPreviewUrl(initialPreviewUrl || null);
    }
  }, [initialPreviewUrl]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const clearObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const applyFile = (file: File | null) => {
    setError("");
    if (!file) {
      clearObjectUrl();
      setPreviewUrl(initialPreviewUrl || null);
      setFileName("");
      onFileSelected?.(null);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (SVG, PNG, JPG, GIF, or WEBP).");
      return;
    }

    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(`Image must be smaller than ${maxSizeMb}MB.`);
      return;
    }

    clearObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setPreviewUrl(url);
    setFileName(file.name);
    onFileSelected?.(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyFile(e.target.files?.[0] || null);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] || null;
    applyFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    applyFile(null);
  };

  return (
    <div className="mt-5 w-full">
      <label
        htmlFor={inputId}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`relative flex w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-dashed transition-colors dark:bg-primary-dark bg-secondary ${
          isDragging
            ? "border-[#333B8A] bg-[#333B8A]/5 dark:border-secondary"
            : error
              ? "border-red-400"
              : "border-gray-700 hover:border-gray-500 dark:hover:border-gray-600"
        } ${previewUrl ? "h-72" : "h-64"}`}
      >
        {previewUrl ? (
          <>
            <img
              src={previewUrl}
              alt={fileName || "Uploaded preview"}
              className="absolute inset-0 h-full w-full object-contain bg-black/5 dark:bg-black/30 p-3"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-4 py-3">
              <p className="truncate text-xs font-medium text-white">
                {fileName || "Current image"}
              </p>
              <span className="shrink-0 rounded-md bg-white/90 px-2 py-1 text-[11px] font-semibold text-primary">
                Change image
              </span>
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white shadow hover:bg-red-700"
              aria-label="Remove image"
            >
              <HiOutlineTrash className="h-4 w-4" />
              Remove
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 pt-5 pb-6 text-center">
            <HiOutlineArrowUpTray className="mb-4 h-8 w-8 text-primary dark:text-secondary" />
            <p className="mb-2 text-sm text-primary dark:text-secondary">
              <span className="font-semibold">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-primary dark:text-secondary">
              SVG, PNG, JPG, GIF or WEBP (MAX. {maxSizeMb}MB)
            </p>
          </div>
        )}
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          className="hidden"
          accept={accept}
          onChange={handleChange}
        />
      </label>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default ImageUpload;
