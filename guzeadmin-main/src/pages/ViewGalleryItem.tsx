import { HiOutlineChevronRight, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useGallery } from "../hooks/useGallery";
import { GalleryItem } from "../utils/galleryApi";
import { printConfigFromGalleryItem } from "../utils/galleryPrintDefaults";
import { getGalleryImageUrl } from "../utils/imageUtils";
import { formatFrw } from "../utils/currency";
import { useConfirmDialog } from "../hooks/useConfirmDialog";

const ViewGalleryItem = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { getGalleryItemById, deleteGalleryItem } = useGallery();
  const { confirm, confirmDialog } = useConfirmDialog();
  
  const [item, setItem] = useState<GalleryItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItem = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const itemData = await getGalleryItemById(parseInt(id));
        setItem(itemData);
      } catch (error) {
        console.error('Failed to fetch gallery item:', error);
        navigate('/gallery');
      } finally {
        setLoading(false);
      }
    };

    fetchItem();
  }, [id, getGalleryItemById, navigate]);

  const handleDelete = async () => {
    if (!item || !id) return;

    const ok = await confirm({
      title: "Delete artwork",
      message: (
        <>
          Are you sure you want to delete{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {item.title}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete artwork",
      variant: "danger",
    });
    if (!ok) return;

    try {
      await deleteGalleryItem(parseInt(id));
      navigate('/gallery');
    } catch (error) {
      console.error('Failed to delete gallery item:', error);
    }
  };

  if (loading) {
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
    <>
    <div className="h-auto border-t dark:border-blackSecondary border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
      <div className="dark:bg-primary-dark bg-secondary w-full">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          {/* Header */}
          <div className="guze-page-header">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                {item.title}
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>Gallery</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>{item.title}</span>
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to={`/gallery/edit/${item.id}`}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
              >
                <HiOutlinePencil className="text-lg" />
                Edit
              </Link>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg transition-colors"
              >
                <HiOutlineTrash className="text-lg" />
                Delete
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="mt-8 px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Images */}
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-primary dark:text-secondary">
                  Gallery Images
                </h3>
                
                {/* Main Image */}
                {item.frontimage && (
                  <div>
                    <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                      Main Image
                    </label>
                    <img
                      src={getGalleryImageUrl(item.frontimage) || ''}
                      alt="Main Image"
                      className="w-full h-64 object-cover rounded-lg border"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent) {
                          parent.innerHTML = '<div class="text-center py-16 text-primary/70 dark:text-secondary/80">Image not available</div>';
                        }
                      }}
                    />
                  </div>
                )}

                {/* Additional Images */}
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((num) => {
                    const imageKey = `image${num}` as keyof GalleryItem;
                    const imageValue = item[imageKey] as string;
                    
                    return imageValue ? (
                      <div key={num}>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Image {num}
                        </label>
                        <img
                          src={getGalleryImageUrl(imageValue) || ''}
                          alt={`Image ${num}`}
                          className="w-full h-32 object-cover rounded-lg border"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent) {
                              parent.innerHTML = '<div class="text-center py-8 text-primary/70 dark:text-secondary/80 text-sm">Image not available</div>';
                            }
                          }}
                        />
                      </div>
                    ) : null;
                  })}
                </div>
                
                {!item.frontimage && !item.image1 && !item.image2 && !item.image3 && !item.image4 && (
                  <div className="text-center py-8 text-primary/70 dark:text-secondary/80">
                    No images available
                  </div>
                )}
              </div>

              {/* Artwork Information */}
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                  <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                    Basic Information
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">
                        Title
                      </label>
                      <p className="text-lg font-semibold text-primary dark:text-secondary mt-1">
                        {item.title}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">
                        Artist
                      </label>
                      <p className="text-lg font-semibold text-primary dark:text-secondary mt-1">
                        {item.artist || 'Unknown Artist'}
                      </p>
                    </div>
                    {item.medium_description && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary">
                          Medium
                        </label>
                        <span className="inline-block px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-sm rounded-full mt-1">
                          {item.medium_description}
                        </span>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">
                        Description
                      </label>
                      <p className="text-gray-600 dark:text-gray-400 mt-1">
                        {item.description || 'No description available'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pricing */}
                <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                  <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                    Pricing
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-400">Original artwork price:</span>
                      <span className="text-2xl font-bold text-green-600 dark:text-green-400">{formatFrw(item.price)}</span>
                    </div>
                  </div>
                </div>

                {/* Print settings summary */}
                {(() => {
                  const print = printConfigFromGalleryItem(item);
                  return (
                    <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                      <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                        Print copy settings
                      </h3>
                      <div className="space-y-3 text-sm">
                        <p>
                          <span className="font-medium">Print available:</span>{' '}
                          {print.print_available ? (
                            <span className="text-green-700">Yes</span>
                          ) : (
                            <span className="text-gray-500">No</span>
                          )}
                        </p>
                        {print.print_available && (
                          <>
                            <p className="text-gray-600 dark:text-gray-400 italic">{print.print_disclaimer}</p>
                            <p>
                              Framed {formatFrw(print.print_framed_extra_rwf)} · Canvas{' '}
                              {formatFrw(print.print_canvas_extra_rwf)}
                            </p>
                            <ul className="space-y-1">
                              {print.print_sizes
                                .filter((s) => s.enabled)
                                .map((s) => (
                                  <li key={s.id} className="flex justify-between border-b border-gray-100 py-1">
                                    <span>{s.label}</span>
                                    <span className="font-medium">{formatFrw(s.price_rwf)}</span>
                                  </li>
                                ))}
                            </ul>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    {confirmDialog}
    </>
  );
};

export default ViewGalleryItem; 