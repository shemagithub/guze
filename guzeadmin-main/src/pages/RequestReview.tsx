import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  HiOutlineChevronRight,
  HiOutlineClipboardCopy,
  HiOutlineLink,
  HiOutlineMail,
  HiOutlineBan,
} from "react-icons/hi";
import {
  InputWithLabel,
  SimpleInput,
  TextAreaInput,
} from "../components";
import ProductSearchSelect from "../components/ProductSearchSelect";
import type { Product } from "../utils/api";
import {
  createReviewRequest,
  fetchReviewRequests,
  resendReviewRequestEmail,
  revokeReviewRequest,
  type ReviewRequest,
} from "../api/reviewRequests";

function statusBadge(status: string) {
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    completed: "bg-green-100 text-green-800",
    expired: "bg-gray-100 text-gray-600",
    revoked: "bg-red-100 text-red-700",
  };
  return map[status] || "bg-gray-100 text-gray-700";
}

const RequestReview = () => {
  const navigate = useNavigate();
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [personalMessage, setPersonalMessage] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [linkToProduct, setLinkToProduct] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [sendEmail, setSendEmail] = useState(true);
  const [expiresInDays, setExpiresInDays] = useState(30);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdUrl, setCreatedUrl] = useState("");
  const [invites, setInvites] = useState<ReviewRequest[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [copied, setCopied] = useState(false);

  const loadInvites = async () => {
    try {
      setLoadingInvites(true);
      const rows = await fetchReviewRequests();
      setInvites(rows);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingInvites(false);
    }
  };

  useEffect(() => {
    loadInvites();
  }, []);

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this invite link:", url);
    }
  };

  const handleCreate = async () => {
    setError("");
    setSuccess("");
    setCreatedUrl("");

    if (sendEmail && !recipientEmail.trim()) {
      setError("Add an email address, or turn off “Send invite email” and share the link yourself.");
      return;
    }
    if (linkToProduct && !selectedProduct?.id) {
      setError("Select a product, or turn off “Link to product”.");
      return;
    }

    try {
      setSaving(true);
      const data = await createReviewRequest({
        recipientName: recipientName.trim(),
        recipientEmail: recipientEmail.trim(),
        personalMessage: personalMessage.trim(),
        productId: linkToProduct ? selectedProduct?.id : null,
        customTitle: linkToProduct ? undefined : customTitle.trim() || undefined,
        sendEmail,
        expiresInDays,
      });
      setCreatedUrl(data.inviteUrl);
      setSuccess(
        data.emailSent
          ? "Invite created and email sent. You can also copy the link below."
          : data.emailError
            ? `Invite created, but email failed (${data.emailError}). Copy the link below.`
            : "Invite link created. Copy and share it with your customer — no account needed."
      );
      setRecipientName("");
      setRecipientEmail("");
      setPersonalMessage("");
      setCustomTitle("");
      setSelectedProduct(null);
      await loadInvites();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create invite");
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (id: number) => {
    try {
      await revokeReviewRequest(id);
      await loadInvites();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not revoke invite");
    }
  };

  const handleResend = async (id: number) => {
    try {
      await resendReviewRequestEmail(id);
      setSuccess("Invite email resent.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not resend email");
    }
  };

  return (
    <div className="h-auto border-t border-blackSecondary border-1 flex dark:bg-primary-dark bg-secondary">
      <div className="dark:bg-primary-dark bg-secondary w-full">
        <div className="dark:bg-primary-dark bg-secondary py-10">
          <div className="px-4 sm:px-6 lg:px-8 pb-8 border-b border-gray-800 flex justify-between items-center max-sm:flex-col max-sm:gap-5">
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold leading-7 dark:text-secondary text-primary">
                Request a review
              </h2>
              <p className="dark:text-secondary text-primary text-base font-normal flex items-center flex-wrap gap-1">
                <span>Dashboard</span>
                <HiOutlineChevronRight className="text-lg" />
                <button type="button" className="hover:underline" onClick={() => navigate("/reviews")}>
                  Reviews
                </button>
                <HiOutlineChevronRight className="text-lg" />
                <span>Request invite</span>
              </p>
              <p className="max-w-2xl text-sm text-primary/70">
                Send a secure link to anyone — they do <strong>not</strong> need a GUZE account.
                They open the link, fill a short form, and the review appears in your Reviews list.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/reviews")}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50"
            >
              Back to reviews
            </button>
          </div>

          <div className="px-4 sm:px-6 lg:px-8 pt-6 space-y-4">
            {error && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
                {success}
              </div>
            )}
            {createdUrl && (
              <div className="rounded-xl border border-[#2c2c6c]/15 bg-[#FEF7DD]/60 p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#2c2c6c]/70">
                  Shareable invite link
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <code className="flex-1 break-all rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800">
                    {createdUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyLink(createdUrl)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2c2c6c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#333B8A]"
                  >
                    <HiOutlineClipboardCopy className="text-lg" />
                    {copied ? "Copied" : "Copy link"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 grid gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-lg font-bold text-[#2c2c6c]">
                <HiOutlineLink className="text-xl" />
                New invite
              </h3>

              <InputWithLabel label="Recipient name (optional)">
                <SimpleInput
                  type="text"
                  placeholder="e.g. Eric"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />
              </InputWithLabel>

              <InputWithLabel label="Recipient email">
                <SimpleInput
                  type="email"
                  placeholder="customer@email.com"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                />
              </InputWithLabel>

              <InputWithLabel label="Personal note (optional)">
                <TextAreaInput
                  placeholder="Thanks for choosing GUZE — we’d love a quick review of your shoes!"
                  rows={3}
                  value={personalMessage}
                  onChange={(e) => setPersonalMessage(e.target.value)}
                />
              </InputWithLabel>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={linkToProduct}
                  onChange={(e) => setLinkToProduct(e.target.checked)}
                  className="rounded border-gray-300"
                />
                Link invite to a catalog product
              </label>

                {linkToProduct ? (
                <ProductSearchSelect
                  value={selectedProduct}
                  onChange={setSelectedProduct}
                  disabled={saving}
                />
              ) : (
                <InputWithLabel label="Review topic / title (optional)">
                  <SimpleInput
                    type="text"
                    placeholder="e.g. Custom sneakers"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                  />
                </InputWithLabel>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={sendEmail}
                    onChange={(e) => setSendEmail(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  Send invite email
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  Expires in
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={expiresInDays}
                    onChange={(e) => setExpiresInDays(Number(e.target.value) || 30)}
                    className="w-16 rounded-lg border border-gray-300 px-2 py-1 text-sm"
                  />
                  days
                </label>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={handleCreate}
                className="w-full rounded-lg bg-[#2c2c6c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#333B8A] disabled:opacity-60"
              >
                {saving ? "Creating…" : sendEmail ? "Create & email invite" : "Create invite link"}
              </button>
            </div>

            <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-bold text-[#2c2c6c]">Recent invites</h3>
              {loadingInvites ? (
                <p className="text-sm text-gray-500">Loading…</p>
              ) : invites.length === 0 ? (
                <p className="text-sm text-gray-500">No invites yet. Create one on the left.</p>
              ) : (
                <ul className="space-y-3 max-h-[32rem] overflow-y-auto pr-1">
                  {invites.map((inv) => (
                    <li
                      key={inv.id}
                      className="rounded-lg border border-gray-100 bg-gray-50/80 p-3 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {inv.recipientName || inv.recipientEmail || "Guest invite"}
                          </p>
                          {inv.recipientEmail && (
                            <p className="truncate text-xs text-gray-500">{inv.recipientEmail}</p>
                          )}
                          <p className="mt-1 text-xs text-gray-500">
                            {inv.productTitle || inv.customTitle || "General review"}
                            {inv.expiresAt
                              ? ` · expires ${new Date(inv.expiresAt).toLocaleDateString()}`
                              : ""}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${statusBadge(
                            inv.status
                          )}`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => copyLink(inv.inviteUrl)}
                          className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                          <HiOutlineClipboardCopy /> Copy link
                        </button>
                        {inv.status === "pending" && inv.recipientEmail && (
                          <button
                            type="button"
                            onClick={() => handleResend(inv.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                          >
                            <HiOutlineMail /> Resend
                          </button>
                        )}
                        {inv.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(inv.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-100 bg-white px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            <HiOutlineBan /> Revoke
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequestReview;
