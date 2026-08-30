import { useCallback, useEffect, useState } from "react";
import { FaStar, FaUser } from "react-icons/fa";
import { API_BASE_URL, BACKEND_ORIGIN, PROFILE_IMAGE_BASE } from "~config/api";

function Stars({ rating = 5 }) {
  const n = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  return (
    <div className="flex items-center gap-0.5" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <FaStar
          key={i}
          className={`text-[11px] sm:text-xs ${
            i < n ? "text-[#FFA500] hero-review-star" : "text-gray-300"
          }`}
          style={{ animationDelay: `${i * 80}ms` }}
        />
      ))}
    </div>
  );
}

function firstPublicName(full) {
  const n = String(full || "").trim();
  if (!n) return "Guze customer";
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0]}.`;
}

function initialsFromName(name) {
  const parts = String(name || "")
    .replace(/\./g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "G";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function profileImageUrl(filename) {
  if (!filename) return null;
  const raw = String(filename).trim();
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("data:")) {
    return raw;
  }
  if (raw.startsWith("/profileImage/")) {
    return `${BACKEND_ORIGIN}${raw}`;
  }
  if (raw.startsWith("profileImage/")) {
    return `${BACKEND_ORIGIN}/${raw}`;
  }
  return `${PROFILE_IMAGE_BASE}${raw.replace(/^\//, "")}`;
}

function reviewImageUrl(filename) {
  if (!filename) return null;
  const raw = String(filename).trim();
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("/reviewImage/")) return `${BACKEND_ORIGIN}${raw}`;
  return `${BACKEND_ORIGIN}/reviewImage/${raw.replace(/^\//, "")}`;
}

function ReviewerAvatar({ name, src }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#333B8A]/15 bg-[#333B8A]/10
        shadow-[0_4px_12px_-6px_rgba(44,44,108,0.45)]"
      aria-hidden={!showImage}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[#333B8A]">
          {name ? (
            <span className="text-xs font-bold tracking-wide">{initialsFromName(name)}</span>
          ) : (
            <FaUser className="text-sm opacity-70" />
          )}
        </div>
      )}
    </div>
  );
}

function mapRatingsPayload(data) {
  // Dedicated public endpoint shape
  if (Array.isArray(data?.reviews)) {
    return {
      reviews: data.reviews.map((r) => ({
        ...r,
        profileImageUrl: profileImageUrl(r.profileImage || r.profile_image),
        reviewImageUrl: reviewImageUrl(r.reviewImage || r.review_image),
      })),
      average: data?.average != null ? Number(data.average) : null,
      count: Number(data?.count) || data.reviews.length,
    };
  }

  // Live production shape: { ratings: [...] }
  const rows = Array.isArray(data?.ratings) ? data.ratings : [];
  const reviews = rows
    .filter((r) => Number(r.rating) >= 4)
    .slice(0, 12)
    .map((r) => {
      const comment = String(r.comment || "").trim();
      const productTitle = r.title || r.product_title || r.custom_title || null;
      const name = firstPublicName(r.reviewer_name || r.name || r.customer_name);
      return {
        id: r.id,
        rating: Number(r.rating) || 0,
        comment: comment || null,
        text: comment || `Rated ${productTitle || "Guze"} ${Number(r.rating) || 0}/5`,
        name,
        productTitle,
        profileImageUrl: profileImageUrl(r.profile_image || r.profileImage),
        reviewImageUrl: reviewImageUrl(r.review_image || r.reviewImage),
      };
    });

  const sum = rows.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
  return {
    reviews,
    average: rows.length ? Number((sum / rows.length).toFixed(1)) : null,
    count: rows.length,
  };
}

async function loadClientReviews() {
  // Use the ratings endpoint that is already live (avoids 404 until /ratings/public is deployed).
  const res = await fetch(`${API_BASE_URL}/products/ratings`);
  if (!res.ok) throw new Error("Failed to load reviews");
  const data = await res.json();
  return mapRatingsPayload(data);
}

/**
 * Company reviews under hero CTAs — real client ratings from the backend.
 */
const HeroReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [avgRating, setAvgRating] = useState(null);
  const [ratingCount, setRatingCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = await loadClientReviews();
        if (cancelled) return;
        setReviews(data.reviews || []);
        setAvgRating(data.average != null ? Number(data.average) : null);
        setRatingCount(Number(data.count) || 0);
        setIndex(0);
      } catch {
        if (!cancelled) {
          setReviews([]);
          setAvgRating(null);
          setRatingCount(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const goTo = useCallback(
    (next) => {
      if (!reviews.length) return;
      setVisible(false);
      window.setTimeout(() => {
        setIndex(((next % reviews.length) + reviews.length) % reviews.length);
        setVisible(true);
      }, 280);
    },
    [reviews.length]
  );

  useEffect(() => {
    if (paused || reviews.length < 2) return undefined;
    const id = window.setInterval(() => {
      goTo(index + 1);
    }, 5200);
    return () => window.clearInterval(id);
  }, [paused, reviews.length, index, goTo]);

  if (loading) {
    return (
      <div className="hero-reviews mt-8 sm:mt-10 md:mt-12 max-w-[500px] mx-auto lg:mx-0">
        <div className="h-28 rounded-2xl border border-[#333B8A]/10 bg-white/40 animate-pulse" />
      </div>
    );
  }

  if (!reviews.length) {
    return null;
  }

  const review = reviews[index] || reviews[0];

  return (
    <div
      className="hero-reviews mt-8 sm:mt-10 md:mt-12 max-w-[500px] mx-auto lg:mx-0 text-left"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-px w-6 bg-[#FFA500]" aria-hidden />
          <p className="text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#333B8A]/70">
            What clients say
          </p>
        </div>
        {avgRating != null && ratingCount > 0 && (
          <p className="text-[11px] sm:text-xs text-gray-500 whitespace-nowrap">
            <span className="font-semibold text-[#333B8A]">{avgRating}</span>
            <FaStar className="inline mx-0.5 text-[#FFA500] text-[10px] align-baseline" />
            · {ratingCount} ratings
          </p>
        )}
      </div>

      <div
        className="relative overflow-hidden rounded-2xl border border-[#333B8A]/10 bg-white/55 backdrop-blur-[2px]
          px-4 py-4 sm:px-5 sm:py-5 shadow-[0_10px_30px_-18px_rgba(44,44,108,0.35)]
          hero-reviews-panel"
        aria-live="polite"
      >
        <div
          className={`transition-all duration-300 ease-out ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <Stars rating={review.rating} />
          <blockquote className="mt-3 mb-4">
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#2c2c6c]/90 font-medium">
              {review.comment ? `“${review.comment}”` : review.text}
            </p>
          </blockquote>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ReviewerAvatar
                name={review.name}
                src={review.profileImageUrl || review.reviewImageUrl}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#333B8A]">{review.name}</p>
                <p className="truncate text-xs text-gray-500">
                  {review.productTitle || "Verified customer"}
                </p>
              </div>
            </div>
            {reviews.length > 1 && (
              <div className="flex shrink-0 gap-1.5" role="tablist" aria-label="Review slides">
                {reviews.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={`Show review ${i + 1}`}
                    onClick={() => goTo(i)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === index
                        ? "w-5 bg-[#FFA500]"
                        : "w-1.5 bg-[#333B8A]/25 hover:bg-[#333B8A]/40"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroReviews;
