import { HiOutlinePaperClip } from 'react-icons/hi2';
import { MailboxMessageDetail } from '../api/mailbox';
import { prepareHtmlForPreview } from '../utils/emailSignature';

const formatDate = (value: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
};

type EmailMessageViewProps = {
  message: MailboxMessageDetail;
};

const MetaRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
    <span className="w-14 shrink-0 text-xs font-semibold uppercase tracking-wide text-gray-400">
      {label}
    </span>
    <span className="break-all text-sm text-gray-800">{value}</span>
  </div>
);

const EmailMessageView = ({ message }: EmailMessageViewProps) => {
  const displayHtml = prepareHtmlForPreview(message.html, message.attachments);

  return (
  <div className="space-y-4">
    <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm">
      <MetaRow label="From" value={message.from} />
      <div className="my-2 h-px bg-gray-100" />
      <MetaRow label="To" value={message.to} />
      {message.cc ? (
        <>
          <div className="my-2 h-px bg-gray-100" />
          <MetaRow label="Cc" value={message.cc} />
        </>
      ) : null}
      <div className="my-2 h-px bg-gray-100" />
      <MetaRow label="Date" value={formatDate(message.date)} />
    </div>

    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 bg-white px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Message</p>
      </div>
      <div className="px-4 py-4 text-sm leading-relaxed text-gray-800">
        {displayHtml ? (
          <div
            className="prose prose-sm max-w-none [&_a]:text-blue-600 [&_a]:underline [&_img]:max-w-full [&_img]:rounded-lg"
            dangerouslySetInnerHTML={{ __html: displayHtml }}
          />
        ) : (
          <pre className="whitespace-pre-wrap font-sans">{message.text || '(Empty message)'}</pre>
        )}
      </div>
    </div>

    {message.attachments?.filter((file) => !file.inline).length > 0 && (
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800">
          <HiOutlinePaperClip className="text-gray-500" />
          Attachments ({message.attachments.filter((file) => !file.inline).length})
        </p>
        <div className="flex flex-wrap gap-2">
          {message.attachments
            .filter((file) => !file.inline)
            .map((file) => (
            <span
              key={`${file.filename}-${file.size}`}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-700"
            >
              <HiOutlinePaperClip className="text-primary" />
              <span className="max-w-[180px] truncate font-medium">{file.filename}</span>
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
