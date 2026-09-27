import {  ImagePreview } from "../components";
import GalleryPrintSettings from "../components/GalleryPrintSettings";
import { HiOutlineChevronRight, HiOutlinePencil, HiOutlineX } from "react-icons/hi";
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useGallery } from "../hooks/useGallery";
import { UpdateGalleryData, GalleryItem } from "../utils/galleryApi";
import { DEFAULT_GALLERY_PRINT_FORM, printConfigFromGalleryItem } from "../utils/galleryPrintDefaults";
import { getGalleryImageUrl, isValidImageFile, isValidImageSize, formatImageSize } from "../utils/imageUtils";

const EditGalleryItem = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { getGalleryItemById, updateGalleryItem } = useGallery();
  
  const [item, setItem] = useState<GalleryItem | null>(null);
  const [formData, setFormData] = useState<UpdateGalleryData>({
    title: '',
    description: '',
    medium_description: '',
    artist: '',
    price: 0,
  });

  const [printSettings, setPrintSettings] = useState(DEFAULT_GALLERY_PRINT_FORM);

  const [imageFiles, setImageFiles] = useState<{
    frontimage?: File;
    image1?: File;
    image2?: File;
    image3?: File;
    image4?: File;
  }>({});

  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const fetchItem = async () => {
      if (!id) return;
      
      try {
        setInitialLoading(true);
        const itemData = await getGalleryItemById(parseInt(id));
        setItem(itemData);
        setFormData({
          title: itemData.title,
          description: itemData.description || '',
          medium_description: itemData.medium_description || '',
          artist: itemData.artist || '',
          price: itemData.price,
        });
        setPrintSettings(printConfigFromGalleryItem(itemData));
      } catch (error) {
        console.error('Failed to fetch gallery item:', error);
        navigate('/gallery');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchItem();
  }, [id, getGalleryItemById, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'number') {
      const numValue = value === '' ? 0 : parseFloat(value);
      if (!isNaN(numValue)) {
        setFormData(prev => ({ ...prev, [name]: numValue as any }));
      }
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>, imageKey: keyof typeof imageFiles) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!isValidImageFile(file)) {
        alert('Please select a valid image file (JPG, PNG, GIF, WebP)');
        return;
      }
      if (!isValidImageSize(file, 5)) {
        alert(`Image size must be less than 5MB. Current size: ${formatImageSize(file.size)}`);
        return;
      }
      
      setImageFiles(prev => ({ ...prev, [imageKey]: file }));
    }
  };

  const removeImage = (imageKey: keyof typeof imageFiles) => {
    setImageFiles(prev => ({ ...prev, [imageKey]: undefined }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string | undefined> = {};
    
    if (!formData.title || typeof formData.title !== 'string' || !formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    if (!formData.price || formData.price <= 0) {
      newErrors.price = 'Price must be greater than 0';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !id) {
      return;
    }

    try {
      setLoading(true);
      
      const galleryDataWithImages = {
        ...formData,
        ...printSettings,
        ...imageFiles,
        ...(formData.price && { price: Number(formData.price) })
      };
      
      await updateGalleryItem(parseInt(id), galleryDataWithImages);
      navigate('/gallery');
    } catch (error) {
      console.error('Failed to update gallery item:', error);
      alert(`Failed to update gallery item: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="h-auto border-t dark:border-blackSecondary border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
        <div className="dark:bg-primary-dark bg-secondary w-full flex justify-center items-center py-20">
          <div className="text-lg dark:text-secondary text-primary">Loading artwork...</div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="h-auto border-t dark:border-blackSecondary border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
        <div className="dark:bg-primary-dark bg-secondary w-full flex justify-center items-center py-20">
          <div className="text-lg dark:text-secondary text-primary">Artwork not found</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-auto border-t dark:border-blackSecondary border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
      <div className="dark:bg-primary-dark bg-secondary w-full">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          {/* Header */}
          <div className="guze-page-header">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                Edit Artwork
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>Gallery</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>Edit</span>
              </p>
            </div>
            <button
              onClick={() => navigate('/gallery')}
              className="flex items-center gap-2 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg transition-colors"
            >
              <HiOutlineX className="text-lg" />
              Cancel
            </button>
          </div>

          {/* Form */}
          <div className="mt-8 px-4 sm:px-6 lg:px-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Basic Information */}
                <div className="space-y-6">
                  <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                    <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                      Basic Information
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Title *
                        </label>
                        <input
                          type="text"
                          name="title"
                          value={formData.title}
                          onChange={handleInputChange}
                          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white ${
                            errors.title ? 'border-red-500' : 'border-primary/30 dark:border-secondary/30'
                          }`}
                          placeholder="Enter artwork title"
                        />
                        {errors.title && (
                          <p className="text-red-500 text-sm mt-1">{errors.title}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Artist
                        </label>
                        <input
                          type="text"
                          name="artist"
                          value={formData.artist}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                          placeholder="Enter artist name"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Description
                        </label>
                        <textarea
                          name="description"
                          value={formData.description}
                          onChange={handleInputChange}
                          rows={3}
                          className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                          placeholder="Enter artwork description"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Medium Description
                        </label>
                        <textarea
                          name="medium_description"
                          value={formData.medium_description}
                          onChange={handleInputChange}
                          rows={2}
                          className="w-full px-3 py-2 border border-primary/30 dark:border-secondary/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                          placeholder="Enter medium description (e.g., Oil on Canvas)"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                    <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                      Pricing
                    </h3>
                    <div className="space-y-4">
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
                          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white ${
                            errors.price ? 'border-red-500' : 'border-primary/30 dark:border-secondary/30'
                          }`}
                          placeholder="0"
                        />
                        <p className="text-xs text-primary/70 dark:text-secondary/80 mt-1">
                          Price should be in Rwandan Francs (RWF)
                        </p>
                        {errors.price && (
                          <p className="text-red-500 text-sm mt-1">{errors.price}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <GalleryPrintSettings value={printSettings} onChange={setPrintSettings} />
                </div>

                {/* Images */}
                <div className="space-y-6">
                  <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                    <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                      Images
                    </h3>
                    <div className="space-y-6">
                      {/* Main Image */}
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Main Image
                        </label>
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <input type="file" accept="image/*" onChange={(e) => handleImageChange(e, 'frontimage')} className="hidden" id="frontimage" />
                            <label htmlFor="frontimage" className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors">
                              Choose New Image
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
                          {!imageFiles.frontimage && item.frontimage && (
                            <div className="text-center">
                              <img
                                src={getGalleryImageUrl(item.frontimage, item.updated_at || item.id) || ''}
                                alt="Current Main Image"
                                className="w-20 h-20 object-cover rounded border"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const parent = target.parentElement;
                                  if (parent) {
                                    parent.innerHTML = '<div class="text-center py-4 text-gray-500 text-xs">Image not available</div>';
                                  }
                                }}
                              />
                              <p className="text-xs text-gray-500 mt-1">Current Image</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Additional Images */}
                      {[1, 2, 3, 4].map((num) => (
                        <div key={num}>
                          <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                            Additional Image {num}
                          </label>
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <input type="file" accept="image/*" onChange={(e) => handleImageChange(e, `image${num}` as keyof typeof imageFiles)} className="hidden" id={`image${num}`} />
                              <label htmlFor={`image${num}`} className="cursor-pointer bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors">
                                Choose New Image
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
                            {!imageFiles[`image${num}` as keyof typeof imageFiles] && item[`image${num}` as keyof GalleryItem] && (
                              <div className="text-center">
                                <img
                                  src={getGalleryImageUrl(item[`image${num}` as keyof GalleryItem] as string, item.updated_at || item.id) || ''}
                                  alt={`Current Additional Image ${num}`}
                                  className="w-20 h-20 object-cover rounded border"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                    const parent = target.parentElement;
                                    if (parent) {
                                      parent.innerHTML = '<div class="text-center py-4 text-gray-500 text-xs">Image not available</div>';
                                    }
                                  }}
                                />
                                <p className="text-xs text-gray-500 mt-1">Current Image</p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/gallery')}
                  className="px-6 py-2 border border-primary/30 dark:border-secondary/30 text-primary dark:text-secondary rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <HiOutlinePencil className="text-lg" />
                      Update Artwork
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditGalleryItem; 