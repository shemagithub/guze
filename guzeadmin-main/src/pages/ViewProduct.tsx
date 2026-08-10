import { HiOutlineChevronRight, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useProducts } from "../hooks/useProducts";
import { Product } from "../utils/api";
import { getProductImageUrl } from "../utils/imageUtils";
import { formatFrw } from "../utils/currency";
import { useConfirmDialog } from "../hooks/useConfirmDialog";

const ViewProduct = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { getProductById, deleteProduct } = useProducts();
  const { confirm, confirmDialog } = useConfirmDialog();
  
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const productData = await getProductById(parseInt(id));
        setProduct(productData);
      } catch (error) {
        console.error('Failed to fetch product:', error);
        navigate('/products');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id, getProductById, navigate]);

  const handleDelete = async () => {
    if (!product || !id) return;

    const ok = await confirm({
      title: "Delete product",
      message: (
        <>
          Are you sure you want to delete{" "}
          <span className="font-semibold text-primary dark:text-secondary">
            {product.title}
          </span>
          ?
        </>
      ),
      warning: "This action cannot be undone.",
      confirmLabel: "Delete product",
      variant: "danger",
    });
    if (!ok) return;

    try {
      await deleteProduct(parseInt(id));
      navigate('/products');
    } catch (error) {
      console.error('Failed to delete product:', error);
    }
  };

  if (loading) {
    return (
      <div className="h-auto border-t dark:border-blackSecondary border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
        <div className="dark:bg-primary-dark bg-secondary w-full flex justify-center items-center py-20">
          <div className="text-lg dark:text-secondary text-primary">Loading product...</div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="h-auto border-t dark:border-blackSecondary border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
        <div className="dark:bg-primary-dark bg-secondary w-full flex justify-center items-center py-20">
          <div className="text-lg dark:text-secondary text-primary">Product not found</div>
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
                {product.title}
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center">
                <span>Dashboard</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>Products</span>{" "}
                <HiOutlineChevronRight className="text-lg" />{" "}
                <span>{product.title}</span>
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to={`/products/edit/${product.id}`}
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

          {/* Product Details */}
          <div className="px-4 sm:px-6 lg:px-8 mt-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Product Images */}
              <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                  Product Images
                </h3>
                <div className="space-y-4">
                  {product.frontimage && (
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                        Front Image
                      </label>
                                              <img
                          src={getProductImageUrl(product.frontimage) || ''}
                          alt="Front Image"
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
                  
                  <div className="grid grid-cols-2 gap-4">
                    {product.image1 && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Image 1
                        </label>
                        <img
                          src={getProductImageUrl(product.image1) || ''}
                          alt="Image 1"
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
                    )}
                    {product.image2 && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Image 2
                        </label>
                        <img
                          src={getProductImageUrl(product.image2) || ''}
                          alt="Image 2"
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
                    )}
                    {product.image3 && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Image 3
                        </label>
                        <img
                          src={getProductImageUrl(product.image3) || ''}
                          alt="Image 3"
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
                    )}
                    {product.image4 && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary mb-2">
                          Image 4
                        </label>
                        <img
                          src={getProductImageUrl(product.image4) || ''}
                          alt="Image 4"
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
                    )}
                  </div>
                  
                  {!product.frontimage && !product.image1 && !product.image2 && !product.image3 && !product.image4 && (
                    <div className="text-center py-8 text-primary/70 dark:text-secondary/80">
                      No images available
                    </div>
                  )}
                </div>
              </div>

              {/* Product Information */}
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
                      <p className="mt-1 text-lg text-primary dark:text-secondary">
                        {product.title}
                      </p>
                    </div>
                    
                    {product.details && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary">
                          Details
                        </label>
                        <p className="mt-1 text-primary dark:text-secondary">
                          {product.details}
                        </p>
                      </div>
                    )}
                    
                    {product.material && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary">
                          Material
                        </label>
                        <p className="mt-1 text-primary dark:text-secondary">
                          {product.material}
                        </p>
                      </div>
                    )}
                    
                    {product.size && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary">
                          Size
                        </label>
                        <p className="mt-1 text-primary dark:text-secondary">
                          {product.size}
                        </p>
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">
                        Status
                      </label>
                      <p className="mt-1 text-primary dark:text-secondary capitalize">
                        {product.status || 'available'}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">
                        Re-order
                      </label>
                      <p className="mt-1 text-primary dark:text-secondary capitalize">
                        {product.reorder || 'on'}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">
                        Washable
                      </label>
                      <p className="mt-1 text-primary dark:text-secondary">
                        {product.washable ? 'Yes' : 'No'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pricing Information */}
                <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                  <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                    Pricing Information
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">
                        Price
                      </label>
                      <p className="mt-1 text-2xl font-bold text-green-600">
                        {formatFrw(product.price)}
                      </p>
                    </div>
                    
                    {product.discount_price && product.discount_price < product.price && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary">
                          Discount Price
                        </label>
                        <p className="mt-1 text-xl font-bold text-red-600 line-through">
                          {formatFrw(product.discount_price)}
                        </p>
                        <p className="text-sm text-green-600">
                          Save {formatFrw(product.price - product.discount_price)}!
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Metadata */}
                <div className="bg-white dark:bg-primary-dark rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-600">
                  <h3 className="text-xl font-bold text-primary dark:text-secondary mb-4">
                    Product Metadata
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-primary dark:text-secondary">
                        Product ID
                      </label>
                      <p className="mt-1 text-primary dark:text-secondary font-mono">
                        #{product.id}
                      </p>
                    </div>
                    
                    {product.created_at && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary">
                          Created At
                        </label>
                        <p className="mt-1 text-primary dark:text-secondary">
                          {new Date(product.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                    
                    {product.updated_at && (
                      <div>
                        <label className="block text-sm font-medium text-primary dark:text-secondary">
                          Last Updated
                        </label>
                        <p className="mt-1 text-primary dark:text-secondary">
                          {new Date(product.updated_at).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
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

export default ViewProduct; 