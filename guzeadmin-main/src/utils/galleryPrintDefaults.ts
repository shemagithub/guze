export interface PrintSizeOption {
  id: string;
  label: string;
  price_rwf: number;
  enabled: boolean;
}

export interface GalleryPrintFormData {
  print_available: boolean;
  print_disclaimer: string;
  print_framed_extra_rwf: number;
  print_canvas_extra_rwf: number;
  print_sizes: PrintSizeOption[];
}

export const DEFAULT_PRINT_DISCLAIMER =
  "Please understand that you're buying a copy of the artwork, not the original painting.";

export const DEFAULT_PRINT_SIZES: PrintSizeOption[] = [
  { id: 'standard', label: 'Standard', price_rwf: 50000, enabled: true },
  { id: 'medium', label: 'Medium', price_rwf: 75000, enabled: true },
  { id: 'large', label: 'Large', price_rwf: 140000, enabled: true },
  { id: 'xlarge', label: 'Extra large', price_rwf: 180000, enabled: true },
];

export const DEFAULT_GALLERY_PRINT_FORM: GalleryPrintFormData = {
  print_available: true,
  print_disclaimer: DEFAULT_PRINT_DISCLAIMER,
  print_framed_extra_rwf: 40000,
  print_canvas_extra_rwf: 80000,
  print_sizes: DEFAULT_PRINT_SIZES,
};

export function printConfigFromGalleryItem(item: {
  print_config?: {
    available?: boolean;
    disclaimer?: string;
    framed_extra_rwf?: number;
    canvas_extra_rwf?: number;
    sizes?: PrintSizeOption[];
  };
  print_available?: boolean;
  print_disclaimer?: string;
  print_framed_extra_rwf?: number;
  print_canvas_extra_rwf?: number;
  print_sizes?: PrintSizeOption[];
}): GalleryPrintFormData {
  const config = item.print_config;
  const sizes = config?.sizes || item.print_sizes || DEFAULT_PRINT_SIZES;

  return {
    print_available:
      config?.available ?? item.print_available ?? DEFAULT_GALLERY_PRINT_FORM.print_available,
    print_disclaimer:
      config?.disclaimer || item.print_disclaimer || DEFAULT_GALLERY_PRINT_FORM.print_disclaimer,
    print_framed_extra_rwf:
      Number(config?.framed_extra_rwf ?? item.print_framed_extra_rwf) ||
      DEFAULT_GALLERY_PRINT_FORM.print_framed_extra_rwf,
    print_canvas_extra_rwf:
      Number(config?.canvas_extra_rwf ?? item.print_canvas_extra_rwf) ||
      DEFAULT_GALLERY_PRINT_FORM.print_canvas_extra_rwf,
    print_sizes: Array.isArray(sizes) && sizes.length > 0 ? sizes : DEFAULT_PRINT_SIZES,
  };
}
