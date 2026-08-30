import { HiOutlinePaperClip } from 'react-icons/hi2';
import { MailboxMessageDetail } from '../api/mailbox';
import { prepareHtmlForPreview } from '../utils/emailSignature';

const formatDate = (value: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
};

const extractDisplayName = (raw: string) => {
  if (!raw) return 'Unknown';
  const match = raw.match(/^"?([^"<]+)"?\s*</);
  if (match?.[1]?.trim()) return match[1].trim();
  const email = raw.match(/[\w.+-]+@[\w.-]+/);
  if (email) return email[0].split('@')[0];
  return raw.split(',')[0].trim() || 'Unknown';
};

const avatarInitials = (raw: string) => {
  const name = extractDisplayName(raw);
  const parts = name.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

type EmailMessageViewProps = {
  message: MailboxMessageDetail;
  compact?: boolean;
};

const EmailMessageView = ({ message, compact = false }: EmailMessageViewProps) => {
  const displayHtml = prepareHtmlForPreview(message.html, message.attachments);
  const fileAttachments = message.attachments?.filter((file) => !file.inline) || [];

  return (
    <div className="space-y-4">
      <div
        className={`rounded-2xl border border-primary/10 bg-white p-4 shadow-sm ${
          compact ? '' : ''
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary">
            {avatarInitials(message.from)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold text-primary">{extractDisplayName(message.from)}</p>
              <p className="text-xs text-gray-400">{formatDate(message.date)}</p>
            </div>
            <p className="mt-0.5 break-all text-xs text-gray-500">{message.from}</p>
            <div className="mt-2 space-y-1 text-xs text-gray-600">
              <p>
                <span className="font-semibold text-gray-400">To</span> {message.to || '—'}
              </p>
              {message.cc ? (
                <p>
                  <span className="font-semibold text-gray-400">Cc</span> {message.cc}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-sm">
        <div className="px-4 py-5 text-sm leading-relaxed text-gray-800 sm:px-6">
          {displayHtml ? (
            <div
              className="prose prose-sm max-w-none [&_a]:text-primary [&_a]:underline [&_img]:max-w-full [&_img]:rounded-lg"
              dangerouslySetInnerHTML={{ __html: displayHtml }}
            />
          ) : (
            <pre className="whitespace-pre-wrap font-sans">{message.text || '(Empty message)'}</pre>
          )}
        </div>
      </div>

      {fileAttachments.length > 0 && (
        <div className="rounded-2xl border border-primary/10 bg-white p-4 shadow-sm">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            <HiOutlinePaperClip />
            Attachments ({fileAttachments.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {fileAttachments.map((file) => (
              <span
                key={`${file.filename}-${file.size}`}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-[#f8f9fb] px-3 py-2.5 text-xs text-gray-700"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <HiOutlinePaperClip />
                </span>
                <span className="max-w-[160px] truncate font-medium">{file.filename}</span>
                {file.size ? (
                  <span className="text-gray-400">({Math.round(file.size / 1024)} KB)</span>
                ) : null}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailMessageView;
