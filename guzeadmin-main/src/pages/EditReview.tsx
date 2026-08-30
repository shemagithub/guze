import { AiOutlineSave } from "react-icons/ai";
import { HiOutlineSave, HiOutlineStar } from "react-icons/hi";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ImageUpload, InputWithLabel, SimpleInput, TextAreaInput } from "../components";
import ProductSearchSelect from "../components/ProductSearchSelect";
import type { Product } from "../utils/api";
import {
  fetchAllRatings,
  ratingDisplayImage,
  updateAdminReview,
} from "../api/reviews";

const EditReview = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [linkToProduct, setLinkToProduct] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewImageFile, setReviewImageFile] = useState<File | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const rows = await fetchAllRatings();
        const row = rows.find((r) => String(r.id) === String(id));
        if (!mounted) return;
        if (!row) {
          setError("Review not found.");
          return;
        }

        const hasProduct = Boolean(row.product_id);
        setLinkToProduct(hasProduct);
        if (hasProduct && row.product_id) {
          setSelectedProduct({
            id: row.product_id,
            title: row.title || `Product #${row.product_id}`,
            price: Number(row.price) || 0,
            frontimage: row.frontimage || undefined,
            material: row.material || undefined,
            size: row.size || undefined,
          });
        } else {
          setCustomTitle(row.custom_title || row.title || "");
        }

        setReviewerName(row.reviewer_name || row.name || "");
        setRating(Number(row.rating) || 5);
        setReviewText(row.comment || "");
        setExistingImageUrl(ratingDisplayImage(row) || null);
      } catch (e) {
        if (mounted) {
          setError(e instanceof Error ? e.message : "Failed to load review");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id]);

  const handleSave = async () => {
    setError("");
    setSuccess("");

    const value = Math.max(1, Math.min(5, Number(rating) || 0));
    if (!value) {
      setError("Enter a rating between 1 and 5.");
      return;
    }

    if (linkToProduct && !selectedProduct?.id) {
      setError("Select a product or turn off “Link to product”.");
      return;
    }

    if (!linkToProduct && !customTitle.trim() && !reviewImageFile && !existingImageUrl) {
      setError("Add a custom title or upload a review image.");
      return;
    }

    try {
      setSaving(true);
      await updateAdminReview(Number(id), {
        linkToProduct,
        productId: linkToProduct ? selectedProduct?.id : null,
        customTitle: linkToProduct ? undefined : customTitle.trim(),
        reviewerName: reviewerName.trim(),
        rating: value,
        comment: reviewText,
        reviewImage: reviewImageFile,
      });
      setSuccess("Review updated.");
      window.setTimeout(() => navigate("/reviews"), 600);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update review");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center bg-secondary">
        <p className="text-sm text-primary/70">Loading review…</p>
      </div>
    );
  }

  return (
    <div className="h-auto border-t border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
      <div className="dark:bg-primary-dark bg-secondary w-full ">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          <div className="px-4 sm:px-6 lg:px-8 pb-8 border-b border-gray-800 flex justify-between items-center max-sm:flex-col max-sm:gap-5">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                Edit Review
              </h2>
            </div>
            <div className="guze-page-actions">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="dark:bg-primary-dark bg-secondary border border-gray-600 w-48 py-2 text-lg dark:hover:border-gray-500 hover:border-gray-400 duration-200 flex items-center justify-center gap-x-2 disabled:opacity-60"
              >
                <AiOutlineSave className="dark:text-secondary text-primary text-xl" />
                <span className="dark:text-secondary text-primary font-medium">
                  {saving ? "Saving…" : "Update review"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/reviews")}
                className="flex w-48 items-center justify-center gap-x-2 bg-primary py-2 text-lg text-white duration-200 hover:bg-primary-dark"
              >
                <HiOutlineSave className="text-xl" />
                <span className="font-medium">Back to reviews</span>
              </button>
            </div>
          </div>

          {(error || success) && (
            <div className="px-4 sm:px-6 lg:px-8 pt-6">
              {error && (
                <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              {success && (
                <div className="rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700">
                  {success}
                </div>
              )}
            </div>
          )}

          <div className="px-4 sm:px-6 lg:px-8 pb-8 pt-8 grid grid-cols-2 gap-x-10 max-xl:grid-cols-1 max-xl:gap-y-10">
            <div>
              <h3 className="text-2xl font-bold leading-7 dark:text-secondary text-primary">
                Review Details
              </h3>

              <div className="mt-4 flex flex-col gap-5">
                <label className="flex cursor-pointer items-center gap-3 text-sm text-primary">
                  <input
                    type="checkbox"
                    checked={linkToProduct}
                    disabled={saving}
                    onChange={(e) => {
                      setLinkToProduct(e.target.checked);
                      if (!e.target.checked) setSelectedProduct(null);
                    }}
                    className="h-4 w-4 rounded border-primary/30 text-primary focus:ring-primary"
                  />
                  Link this review to an existing catalog product
                </label>

                {linkToProduct ? (
                  <InputWithLabel label="Product to rate">
                    <ProductSearchSelect
                      value={selectedProduct}
                      onChange={setSelectedProduct}
                      disabled={saving}
                    />
                  </InputWithLabel>
                ) : (
                  <InputWithLabel label="Review title">
                    <SimpleInput
                      type="text"
                      placeholder="Custom review title"
                      value={customTitle}
                      disabled={saving}
                      onChange={(e) => setCustomTitle(e.target.value)}
                    />
                  </InputWithLabel>
                )}

                <InputWithLabel label="Reviewer name (optional)">
                  <SimpleInput
                    type="text"
                    placeholder="Customer or display name"
                    value={reviewerName}
                    disabled={saving}
                    onChange={(e) => setReviewerName(e.target.value)}
                  />
                </InputWithLabel>

                <InputWithLabel label="Rating">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          disabled={saving}
                          onClick={() => setRating(star)}
                          className="rounded p-0.5 focus:outline-none disabled:opacity-60"
                          aria-label={`Rate ${star} stars`}
                        >
                          <HiOutlineStar
                            className={`h-7 w-7 ${
                              star <= rating
                                ? "fill-accent text-accent"
                                : "text-primary/30"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={rating}
                      disabled={saving}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="h-10 w-20 rounded border border-primary/30 bg-white px-2 text-sm text-primary outline-none focus:border-primary"
                    />
                  </div>
                </InputWithLabel>

                <InputWithLabel label="Review Text">
                  <TextAreaInput
                    placeholder="Enter review text..."
                    value={reviewText}
                    disabled={saving}
                    onChange={(e) => setReviewText(e.target.value.slice(0, 600))}
                  />
                </InputWithLabel>
              </div>
            </div>

            <div>
              <h3 className="text-2xl font-bold leading-7 dark:text-secondary text-primary">
                Review image
              </h3>
              <ImageUpload
                initialPreviewUrl={existingImageUrl}
                onFileSelected={setReviewImageFile}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditReview;
