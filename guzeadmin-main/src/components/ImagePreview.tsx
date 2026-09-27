import React, { useEffect, useState } from 'react';
import { formatImageSize } from '../utils/imageUtils';

interface ImagePreviewProps {
  file: File;
  onRemove: () => void;
  className?: string;
  showFileInfo?: boolean;
}

const ImagePreview: React.FC<ImagePreviewProps> = ({
  file,
  onRemove,
  className = '',
  showFileInfo = false
}) => {
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  if (!imageUrl) return null;

  return (
    <div className={`relative ${className}`}>
      <img
        src={imageUrl}
        alt="Preview"
        className="w-full h-full object-cover rounded border"
      />
      <button
        type="button"
        onClick={onRemove}
        className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-700 transition-colors text-sm font-bold"
        title="Remove image"
      >
        ×
      </button>

      {showFileInfo && (
        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white text-xs p-2 rounded-b">
          <div className="truncate">{file.name}</div>
          <div>{formatImageSize(file.size)}</div>
        </div>
      )}
    </div>
  );
};

export default ImagePreview;
