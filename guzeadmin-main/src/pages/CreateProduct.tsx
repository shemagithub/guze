import { ImagePreview } from "../components";
import { HiOutlineChevronRight, HiOutlinePlus, HiOutlineX } from "react-icons/hi";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProducts } from "../hooks/useProducts";
import { CreateProductData } from "../utils/api";
import { isValidImageFile, isValidImageSize, formatImageSize } from "../utils/imageUtils";

const CreateProduct = () => {
  const navigate = useNavigate();
  const { createProduct, loading } = useProducts();
  
  const [formData, setFormData] = useState<CreateProductData>({
    title: '',
    details: '',
    material: '',
    size: '',
    washable: false,
    price: 0,
    discount_price: 0,
    status: 'available',
    reorder: 'on',
  });

  const [imageFiles, setImageFiles] = useState<{
    frontimage?: File;
    image1?: File;
    image2?: File;
    image3?: File;
    image4?: File;
  }>({});

  const [errors, setErrors] = useState<Partial<CreateProductData>>({});

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      const numValue = value === '' ? 0 : parseFloat(value);
      if (!isNaN(numValue)) {
        setFormData(prev => ({ ...prev, [name]: numValue }));
      }
    } else {
      // Handle text inputs (text, textarea, select)
      setFormData(prev => ({ ...prev, [name]: value }));
    }
    
    // Clear error when user starts typing
    if (errors[name as keyof CreateProductData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>, imageKey: keyof typeof imageFiles) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!isValidImageFile(file)) {
        alert('Please select a valid image file (JPG, PNG, GIF, WebP)');
        return;
      }
      // Validate file size (5MB limit)
      if (!isValidImageSize(file, 5)) {
        alert(`Image size must be less than 5MB. Current size: ${formatImageSize(file.size)}`);
        return;
      }
      
      setImageFiles(prev => ({ ...prev, [imageKey]: file }));
    }
  };

  const removeImage = (imageKey: keyof typeof imageFiles) => {
    setImageFiles(prev => {
      const newState = { ...prev };
      delete newState[imageKey];
      return newState;
    });
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<CreateProductData> = {};

    if (!formData.title || typeof formData.title !== 'string' || !formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.price || formData.price <= 0) {
      newErrors.price = 'Price must be greater than 0';
    }

    if (formData.discount_price && formData.discount_price >= formData.price) {
      newErrors.discount_price = 'Discount price must be less than regular price';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      // Ensure we have valid data before submission
      const productDataWithImages = {
        ...formData,
        ...imageFiles,
        // Ensure price is a valid number
        price: Number(formData.price) || 0,
        discount_price: formData.discount_price ? Number(formData.discount_price) : undefined
      };
      
      await createProduct(productDataWithImages);
      navigate('/products');
    } catch (error) {
      console.error('Failed to create product:', error);
    }
  };

  const handleCancel = () => {
    navigate('/products');
  };

  return (
    <div className="guze-page w-full min-w-0">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          {/* Header */}
          <div className="guze-page-header">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                Create Product
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>Products</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>Create Product</span>
              </p>
            </div>
          </div>

          {/* Form */}
          <div className="px-4 sm:px-6 lg:px-8 mt-8">
            <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                      errors.title ? 'border-red-500' : 'border-primary/30 dark:border-secondary/30'
                    }`}
                    placeholder="Enter product title"
                  />
                  {errors.title && (
                    <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                  )}
                </div>

                {/* Details */}
                <div>
                  <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                    Product Details
                  </label>
                  <textarea
                    name="details"
                    value={formData.details}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="Enter product details"
                  />
                </div>

                {/* Material and Size */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Material
                    </label>
                    <input
                      type="text"
                      name="material"
                      value={formData.material}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      placeholder="Enter material"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Size
                    </label>
                    <input
                      type="text"
                      name="size"
                      value={formData.size}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      placeholder="Enter size"
                    />
                  </div>
                </div>

                {/* Status & Re-order */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Status
                    </label>
                    <select
                      name="status"
                      value={formData.status || 'available'}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    >
                      <option value="available">Available</option>
                      <option value="sold">Sold</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Re-order
                    </label>
                    <select
                      name="reorder"
                      value={formData.reorder || 'on'}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    >
                      <option value="on">On</option>
                      <option value="off">Off</option>
                    </select>
                  </div>
                </div>

                {/* Washable */}
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="washable"
                      checked={formData.washable}
                      onChange={handleInputChange}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-primary dark:text-secondary">
                      Washable
                    </span>
                  </label>
                </div>

                {/* Price and Discount Price */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Price (RWF) *
                    </label>
                    <input
                      type="number"
                      name="price"
                      value={formData.price || ''}
                      onChange={handleInputChange}
                      step="1"
                      min="0"
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                        errors.price ? 'border-red-500' : 'border-primary/30 dark:border-secondary/30'
                      }`}
                      placeholder="Enter price in RWF"
                    />
                    {errors.price && (
                      <p className="mt-1 text-sm text-red-600">{errors.price}</p>
                    )}
                    <p className="mt-1 text-xs text-primary/70 dark:text-secondary/80">Price should be in Rwandan Francs (RWF)</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Discount Price (RWF)
                    </label>
                    <input
                      type="number"
                      name="discount_price"
                      value={formData.discount_price || ''}
                      onChange={handleInputChange}
                      step="1"
                      min="0"
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                        errors.discount_price ? 'border-red-500' : 'border-primary/30 dark:border-secondary/30'
                      }`}
                      placeholder="Enter discount price in RWF (optional)"
                    />
                    {errors.discount_price && (
                      <p className="mt-1 text-sm text-red-600">{errors.discount_price}</p>
                    )}
                                  </div>
              </div>

              {/* Image Uploads */}
              <div>
                <h4 className="text-lg font-bold text-primary dark:text-secondary mb-4">
                  Product Images
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Front Image */}
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Front Image *
                    </label>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageChange(e, 'frontimage')}
                          className="hidden"
                          id="frontimage"
                        />
                        <label
                          htmlFor="frontimage"
                          className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                        >
                          Choose Image
                        </label>
                      </div>
                                              {imageFiles.frontimage && (
                          <div className="w-32 h-32">
                            <ImagePreview
                              file={imageFiles.frontimage}
                              onRemove={() => removeImage('frontimage')}
                              className="w-full h-full"
                              showFileInfo={true}
                            />
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Additional Images */}
                  {[1, 2, 3, 4].map((num) => (
                    <div key={num}>
                      <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                        Image {num}
                      </label>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, `image${num}` as keyof typeof imageFiles)}
                            className="hidden"
                            id={`image${num}`}
                          />
                          <label
                            htmlFor={`image${num}`}
                            className="cursor-pointer bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
                          >
                            Choose Image
                          </label>
                        </div>
                        {imageFiles[`image${num}` as keyof typeof imageFiles] && (
                          <div className="w-24 h-24">
                            <ImagePreview
                              file={imageFiles[`image${num}` as keyof typeof imageFiles]!}
                              onRemove={() => removeImage(`image${num}` as keyof typeof imageFiles)}
                              className="w-full h-full"
                              showFileInfo={true}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Supported formats: JPG, PNG, GIF. Maximum size: 5MB per image.
                </p>
              </div>

              {/* Form Actions */}
              <div className="flex gap-4 pt-6">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-2 px-6 rounded-lg transition-colors"
                  >
                    <HiOutlinePlus className="text-lg" />
                    {loading ? 'Creating...' : 'Create Product'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-6 py-2 border border-primary/30 dark:border-secondary/30 text-primary dark:text-secondary rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
  );
};

export default CreateProduct;
