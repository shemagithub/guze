import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaStar } from 'react-icons/fa';
import Seo from '~components/SEO/Seo';
import { API_BASE_URL } from '~config/api';

function StarPicker({ value, onChange, disabled }) {
  const [hover, setHover] = useState(0);
  const active = hover || value;
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          disabled={disabled}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(star)}
          className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFA500] disabled:opacity-50"
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
        >
          <FaStar
            className={`text-2xl sm:text-3xl ${
              star <= active ? 'text-[#FFA500]' : 'text-[#333B8A]/25'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

/**
 * Public guest review form — opened via invite link from admin.
 * No login required.
 */
const ReviewInvitePage = () => {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState(null);
  const [status, setStatus] = useState('pending');
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [done, setDone] = useState(false);

  const loadInvite = useCallback(async () => {
    if (!token) {
      setLoadError('This review link is missing or incomplete.');
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setLoadError('');
      const res = await fetch(`${API_BASE_URL}/review-requests/invite/${encodeURIComponent(token)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(data.status || 'invalid');
        setLoadError(data.message || 'This review link is not available.');
        setInvite(null);
        return;
      }
      setStatus(data.status || 'pending');
      setInvite(data.invite || null);
      if (data.invite?.recipientName) setName(data.invite.recipientName);
      if (data.invite?.alreadySubmitted || data.status === 'completed') {
        setDone(true);
      }
    } catch {
      setLoadError('Could not load this invite. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadInvite();
  }, [loadInvite]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const onPickPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSubmitError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError('Photo must be smaller than 5MB.');
      return;
    }
    setSubmitError('');
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const headline = useMemo(() => {
    if (invite?.productTitle) return `Review: ${invite.productTitle}`;
    return 'Share your GUZE experience';
  }, [invite]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!name.trim()) {
      setSubmitError('Please enter your name.');
      return;
    }
    if (!rating) {
      setSubmitError('Please choose a star rating.');
      return;
    }
    if (!comment.trim() || comment.trim().length < 8) {
      setSubmitError('Please write at least a short sentence about your experience.');
      return;
    }

    try {
      setSubmitting(true);
      const form = new FormData();
      form.append('reviewerName', name.trim());
      form.append('rating', String(rating));
      form.append('comment', comment.trim());
      if (photo) form.append('reviewImage', photo);

      const res = await fetch(`${API_BASE_URL}/review-requests/invite/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.message || 'Could not submit your review. Please try again.');
        if (res.status === 409 || res.status === 410) {
          setStatus(data.status || status);
          if (res.status === 409) setDone(true);
        }
        return;
      }
      setDone(true);
      setStatus('completed');
    } catch {
      setSubmitError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[70vh] bg-[#FEF7DD] px-4 py-10 sm:py-14">
      <Seo
        title="Leave a review | GUZE Kustomz"
        description="Share your experience with GUZE Kustomz. No account required."
      />

      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#333B8A]/70">
            GUZE Kustomz
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#2c2c6c] sm:text-3xl">{headline}</h1>
          <p className="mt-2 text-sm text-gray-600">
            No account needed — this private link was made just for you.
          </p>
        </div>

        <div className="rounded-2xl border border-[#333B8A]/10 bg-white/90 p-5 shadow-[0_12px_40px_-20px_rgba(44,44,108,0.35)] sm:p-7">
          {loading ? (
            <div className="space-y-3 animate-pulse py-6">
              <div className="h-4 w-2/3 rounded bg-[#333B8A]/10" />
              <div className="h-4 w-full rounded bg-[#333B8A]/10" />
              <div className="h-24 rounded-xl bg-[#333B8A]/10" />
            </div>
          ) : loadError && !done ? (
            <div className="py-4 text-center">
              <p className="text-base font-semibold text-[#2c2c6c]">Invite unavailable</p>
              <p className="mt-2 text-sm text-gray-600">{loadError}</p>
              <Link
                to="/"
                className="mt-6 inline-flex rounded-full bg-[#2c2c6c] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#333B8A]"
              >
                Back to home
              </Link>
            </div>
          ) : done ? (
            <div className="py-6 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF7DD] border-2 border-[#E8DFC8]">
                <FaStar className="text-2xl text-[#FFA500]" />
              </div>
              <p className="text-xl font-bold text-[#2c2c6c]">Thank you!</p>
              <p className="mt-2 text-sm text-gray-600">
                Your review was submitted successfully. We appreciate you taking the time.
              </p>
              <Link
                to="/store"
                className="mt-6 inline-flex rounded-full bg-[#FFA500] px-6 py-2.5 text-sm font-bold text-[#FEF7DD] hover:bg-[#ff8c00]"
              >
                Visit the store
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-5">
              {invite?.personalMessage ? (
                <div className="rounded-xl border-l-4 border-[#FFA500] bg-[#FEF7DD]/80 px-4 py-3 text-sm text-[#2c2c6c] leading-relaxed">
                  {invite.personalMessage}
                </div>
              ) : null}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#2c2c6c]">Your name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={submitting}
                  maxLength={120}
                  placeholder="How should we credit you?"
                  className="w-full rounded-xl border border-[#333B8A]/20 bg-white px-3.5 py-2.5 text-sm text-[#2c2c6c] outline-none focus:border-[#2c2c6c] focus:ring-2 focus:ring-[#2c2c6c]/15"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#2c2c6c]">Your rating</label>
                <StarPicker value={rating} onChange={setRating} disabled={submitting} />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#2c2c6c]">Your review</label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  disabled={submitting}
                  rows={4}
                  maxLength={600}
                  placeholder="What did you love? Fit, quality, design, service…"
                  className="w-full resize-y rounded-xl border border-[#333B8A]/20 bg-white px-3.5 py-2.5 text-sm text-[#2c2c6c] outline-none focus:border-[#2c2c6c] focus:ring-2 focus:ring-[#2c2c6c]/15"
                  required
                />
                <p className="mt-1 text-right text-xs text-gray-400">{comment.length}/600</p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#2c2c6c]">
                  Photo <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={onPickPhoto}
                  disabled={submitting}
                  className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-full file:border-0 file:bg-[#2c2c6c] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-[#333B8A]"
                />
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="mt-3 h-28 w-28 rounded-xl object-cover border border-[#E8DFC8]"
                  />
                ) : null}
              </div>

              {submitError ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {submitError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#2c2c6c] py-3 text-sm font-bold text-white shadow-md hover:bg-[#333B8A] disabled:opacity-60"
              >
                {submitting ? 'Submitting…' : 'Submit review'}
              </button>

              <p className="text-center text-xs text-gray-500">
                By submitting, you agree we may show your review (first name) on guzekustomz.com.
              </p>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-gray-500">
          <Link to="/" className="text-[#333B8A] hover:underline">
            guzekustomz.com
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ReviewInvitePage;
