import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  HiOutlineArrowPath,
  HiOutlineArrowsPointingIn,
  HiOutlineArrowsPointingOut,
  HiOutlineEnvelope,
  HiOutlinePaperAirplane,
  HiOutlineTrash,
  HiOutlineXMark,
} from 'react-icons/hi2';
import { GuzeSearchField, TablePaginationFooter, ConfirmDialog } from '../components';
import EmailComposeEditor, { ComposeAttachment } from '../components/EmailComposeEditor';
import EmailMessageView from '../components/EmailMessageView';
import { useCompanySettings } from '../context/CompanySettingsContext';
import {
  appendSignature,
  getIncludeSignaturePreference,
  getStoredSignature,
  htmlToPlainText,
  isHtmlEmpty,
  prepareHtmlForSend,
  saveIncludeSignaturePreference,
  saveSignature,
  stripSignature,
} from '../utils/emailSignature';
import {
  deleteMailboxMessage,
  getMailboxMessage,
  getMailboxStatus,
  listMailboxFolders,
  listMailboxMessages,
  MailboxMessageDetail,
  MailboxMessageSummary,
  replyMailboxMessage,
  sendMailboxMessage,
} from '../api/mailbox';

type ComposeMode = 'new' | 'reply' | 'replyAll' | null;

const resolveSentFolderPath = (
  folderList: Array<{ path: string; name: string; specialUse?: string | null }>
) => {
  const bySpecial = folderList.find((folder) => folder.specialUse === '\\Sent');
  if (bySpecial) return bySpecial.path;
  const byName = folderList.find(
    (folder) =>
      folder.name?.toLowerCase() === 'sent' ||
      /(^|\.|\/)sent$/i.test(folder.path)
  );
  return byName?.path || 'Sent';
};

const formatDate = (value: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
};

const Emails = () => {
  const { settings } = useCompanySettings();
  const companyName = settings?.companyName || 'Guze Kustomz';
  const [folders, setFolders] = useState<Array<{ path: string; name: string; unseen?: number | null; specialUse?: string | null }>>([]);
  const [activeFolder, setActiveFolder] = useState('INBOX');
  const [messages, setMessages] = useState<MailboxMessageSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mailboxUser, setMailboxUser] = useState('');
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<MailboxMessageDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [composeMode, setComposeMode] = useState<ComposeMode>(null);
  const [composeTo, setComposeTo] = useState('');
  const [composeCc, setComposeCc] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeHtml, setComposeHtml] = useState('');
  const [deleteConfirmUid, setDeleteConfirmUid] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [composeAttachments, setComposeAttachments] = useState<ComposeAttachment[]>([]);
  const [includeSignature, setIncludeSignature] = useState(getIncludeSignaturePreference);
  const [signatureHtml, setSignatureHtml] = useState(() => getStoredSignature(companyName));
  const [showSignatureEditor, setShowSignatureEditor] = useState(false);
  const [signatureDraft, setSignatureDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [isFullMode, setIsFullMode] = useState(false);
  const [isViewerFullscreen, setIsViewerFullscreen] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const status = await getMailboxStatus();
      setMailboxUser(status.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not connect to mailbox');
    }
  }, []);

  const loadFolders = useCallback(async () => {
    try {
      const data = await listMailboxFolders();
      const main = data.filter((f) =>
        ['INBOX', 'Sent', 'Drafts', 'Trash', 'Spam', 'Junk'].some((name) =>
          f.path.toUpperCase().includes(name.toUpperCase())
        )
      );
      setFolders(main.length ? main : data.slice(0, 8));
      return main.length ? main : data.slice(0, 8);
    } catch {
      const fallback = [{ path: 'INBOX', name: 'INBOX' }];
      setFolders(fallback);
      return fallback;
    }
  }, []);

  const loadMessages = useCallback(async (folderOverride?: string) => {
    const folder = folderOverride ?? activeFolder;
    try {
      setLoading(true);
      setError(null);
      const data = await listMailboxMessages({
        folder,
        page: folderOverride ? 1 : page,
        limit: rowsPerPage,
        search: searchTerm.trim() || undefined,
      });
      setMessages(data.messages);
      setTotal(data.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load emails');
      setMessages([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [activeFolder, page, rowsPerPage, searchTerm]);

  useEffect(() => {
    loadStatus();
    loadFolders();
  }, [loadStatus, loadFolders]);

  useEffect(() => {
    setSignatureHtml(getStoredSignature(companyName));
  }, [companyName]);

  const buildComposeHtml = (includeSig: boolean) => {
    const base = '<p><br/></p>';
    return includeSig ? appendSignature(base, signatureHtml) : base;
  };

  const resetCompose = () => {
    setComposeHtml(buildComposeHtml(includeSignature));
    setComposeAttachments([]);
  };

  const mapAttachmentsForApi = (items: ComposeAttachment[]) =>
    items.map(({ filename, contentType, content, cid }) => ({
      filename,
      contentType,
      content,
      ...(cid ? { cid } : {}),
    }));

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    if (!isFullMode && !isViewerFullscreen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isViewerFullscreen) {
        setIsViewerFullscreen(false);
        return;
      }
      if (isFullMode) setIsFullMode(false);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullMode, isViewerFullscreen]);

  const openMessage = async (uid: number) => {
    setIsViewerFullscreen(false);
    setSelectedUid(uid);
    setDetailLoading(true);
    setComposeMode(null);
    try {
      const detail = await getMailboxMessage(uid, activeFolder);
      setSelectedMessage(detail);
      setMessages((prev) =>
        prev.map((item) => (item.uid === uid ? { ...item, seen: true } : item))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load email');
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedUid(null);
    setSelectedMessage(null);
    setComposeMode(null);
    setIsViewerFullscreen(false);
  };

  const openCompose = () => {
    setIsViewerFullscreen(false);
    setComposeMode('new');
    setComposeTo('');
    setComposeCc('');
    setComposeSubject('');
    resetCompose();
    setSelectedMessage(null);
    setSelectedUid(null);
  };

  const openReply = (replyAll = false) => {
    if (!selectedMessage) return;
    setComposeMode(replyAll ? 'replyAll' : 'reply');
    setComposeTo(selectedMessage.replyTo || selectedMessage.from);
    setComposeCc('');
    setComposeSubject(
      selectedMessage.subject.startsWith('Re:')
        ? selectedMessage.subject
        : `Re: ${selectedMessage.subject}`
    );
    resetCompose();
  };

  const handleIncludeSignatureChange = (value: boolean) => {
    setIncludeSignature(value);
    saveIncludeSignaturePreference(value);
    setComposeHtml((current) =>
      value ? appendSignature(current, signatureHtml) : stripSignature(current)
    );
  };

  const handleSaveSignature = () => {
    saveSignature(signatureDraft);
    setSignatureHtml(signatureDraft);
    setShowSignatureEditor(false);
    if (includeSignature) {
      setComposeHtml((current) => appendSignature(stripSignature(current), signatureDraft));
    }
    setSuccess('Signature saved');
  };

  const handleSend = async () => {
    const rawHtml = includeSignature
      ? appendSignature(stripSignature(composeHtml), signatureHtml)
      : stripSignature(composeHtml);
    const bodyHtml = prepareHtmlForSend(rawHtml);

    if (isHtmlEmpty(bodyHtml)) {
      setError('Message body is required');
      return;
    }

    const payload = {
      html: bodyHtml,
      text: htmlToPlainText(bodyHtml),
      attachments: mapAttachmentsForApi(composeAttachments),
    };

    try {
      setSending(true);
      setError(null);
      setSuccess(null);

      let sendResult: { savedToSent?: boolean; sentFolder?: string | null } = {};

      if (composeMode === 'new') {
        if (!composeTo.trim() || !composeSubject.trim()) {
          setError('To and subject are required');
          return;
        }
        sendResult = await sendMailboxMessage({
          to: composeTo.trim(),
          cc: composeCc.trim() || undefined,
          subject: composeSubject.trim(),
          ...payload,
        });
      } else if (selectedUid && (composeMode === 'reply' || composeMode === 'replyAll')) {
        sendResult = await replyMailboxMessage(selectedUid, {
          folder: activeFolder,
          replyAll: composeMode === 'replyAll',
          ...payload,
        });
      }

      const updatedFolders = await loadFolders();
      const sentFolder =
        sendResult.sentFolder || resolveSentFolderPath(updatedFolders || folders);

      setComposeMode(null);
      setComposeHtml('');
      setComposeAttachments([]);
      closeDetail();
      setPage(1);
      setActiveFolder(sentFolder);

      setSuccess(
        sendResult.savedToSent
          ? 'Email sent and saved to Sent folder'
          : 'Email sent successfully'
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send email');
    } finally {
      setSending(false);
    }
  };

  const requestDelete = (uid: number) => {
    setDeleteConfirmUid(uid);
  };

  const handleDeleteConfirm = async () => {
    if (deleteConfirmUid == null) return;
    setDeleteLoading(true);
    try {
      await deleteMailboxMessage(deleteConfirmUid, activeFolder);
      if (selectedUid === deleteConfirmUid) closeDetail();
      setDeleteConfirmUid(null);
      setSuccess('Email deleted');
      await loadMessages();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete email');
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage));

  const folderButtons = useMemo(() => {
    const defaults = [{ path: 'INBOX', name: 'Inbox', specialUse: null as string | null }];
    if (folders.length === 0) return defaults;
    return folders.map((f) => ({
      path: f.path,
      name: f.name || f.path,
      unseen: f.unseen,
      specialUse: (f as { specialUse?: string | null }).specialUse ?? null,
    }));
  }, [folders]);

  return (
    <div
      className={
        isFullMode
          ? 'fixed inset-0 z-[200] flex flex-col overflow-hidden bg-secondary'
          : 'min-h-full bg-secondary p-4 sm:p-6 lg:p-8'
      }
    >
      <div
        className={`mb-6 flex shrink-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${
          isFullMode ? 'border-b border-gray-200 bg-white px-4 py-4 sm:px-6' : ''
        }`}
      >
        <div>
          <h1 className="text-2xl font-bold text-primary dark:text-secondary">Email</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
            {mailboxUser ? `Connected as ${mailboxUser}` : 'Manage support inbox via IMAP'}
            {isFullMode ? ' · Full mode' : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setIsFullMode((value) => !value)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50"
            aria-pressed={isFullMode}
          >
            {isFullMode ? (
              <>
                <HiOutlineArrowsPointingIn className="text-base" />
                Exit full mode
              </>
            ) : (
              <>
                <HiOutlineArrowsPointingOut className="text-base" />
                Full mode
              </>
            )}
          </button>
          <button
            type="button"
            onClick={openCompose}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            <HiOutlinePaperAirplane className="text-base" />
            Compose
          </button>
          <button
            type="button"
            onClick={() => {
              loadStatus();
              loadMessages();
              loadFolders();
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50"
          >
            <HiOutlineArrowPath className="text-base" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className={`mb-4 shrink-0 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 ${isFullMode ? 'mx-4 sm:mx-6' : ''}`}>
          {error}
        </div>
      )}
      {success && (
        <div className={`mb-4 shrink-0 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 ${isFullMode ? 'mx-4 sm:mx-6' : ''}`}>
          {success}
        </div>
      )}

      <div
        className={`grid min-h-0 flex-1 gap-4 lg:grid-cols-[220px,1fr] ${
          isFullMode ? 'overflow-hidden px-4 pb-4 sm:px-6 sm:pb-6' : ''
        }`}
      >
        <aside className={`rounded-xl border border-gray-200 bg-white p-3 shadow-sm ${isFullMode ? 'overflow-y-auto' : ''}`}>
          <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Folders</p>
          <ul className="space-y-1">
            {folderButtons.map((folder) => (
              <li key={folder.path}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFolder(folder.path);
                    setPage(1);
                    closeDetail();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                    activeFolder === folder.path
                      ? 'bg-primary/10 font-medium text-primary'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <HiOutlineEnvelope />
                    {folder.name}
                  </span>
                  {folder.unseen ? (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-white">
                      {folder.unseen}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className={`flex min-h-0 flex-col gap-4 ${isFullMode ? 'overflow-hidden' : ''}`}>
          <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <GuzeSearchField
              value={searchTerm}
              onChange={(value) => {
                setSearchTerm(value);
                setPage(1);
              }}
              placeholder="Search subject, sender, recipient..."
            />
          </div>

          <div className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm ${isFullMode ? 'flex-1' : ''}`}>
            <div className={`overflow-x-auto ${isFullMode ? 'min-h-0 flex-1 overflow-y-auto' : ''}`}>
              <table className="min-w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-3">From</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-gray-500">
                        Loading emails...
                      </td>
                    </tr>
                  ) : messages.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-gray-500">
                        No emails in this folder
                      </td>
                    </tr>
                  ) : (
                    messages.map((message) => (
                      <tr
                        key={message.uid}
                        className={`cursor-pointer border-b border-gray-100 hover:bg-gray-50 ${
                          selectedUid === message.uid ? 'bg-primary/5' : ''
                        } ${!message.seen ? 'font-semibold' : ''}`}
                        onClick={() => openMessage(message.uid)}
                      >
                        <td className="max-w-[180px] truncate px-4 py-3">{message.from || '—'}</td>
                        <td className="max-w-[280px] truncate px-4 py-3">{message.subject}</td>
                        <td className="whitespace-nowrap px-4 py-3">{formatDate(message.date)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              requestDelete(message.uid);
                            }}
                            className="rounded p-1 text-red-600 hover:bg-red-50"
                            aria-label="Delete email"
                          >
                            <HiOutlineTrash />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <TablePaginationFooter
              currentPage={page}
              totalPages={totalPages}
              pageSize={rowsPerPage}
              totalItems={total}
              onPageChange={setPage}
              onPageSizeChange={(value) => {
                setRowsPerPage(value);
                setPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {(selectedMessage || composeMode) && (
        <div
          className={`fixed inset-0 flex bg-black/40 ${
            isViewerFullscreen ? 'z-[300] items-stretch p-0' : 'z-50 items-end justify-center p-4 sm:items-center'
          }`}
        >
          <div
            className={`flex flex-col overflow-hidden bg-white shadow-xl ${
              isViewerFullscreen
                ? 'h-full w-full rounded-none'
                : 'max-h-[90vh] w-full max-w-3xl rounded-xl'
            }`}
          >
            <div className="flex items-center justify-between border-b border-gray-200 bg-gradient-to-r from-primary/5 to-white px-4 py-3">
              <div className="min-w-0 pr-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary/70">
                  {composeMode === 'new' ? 'New message' : composeMode ? 'Reply' : 'Inbox message'}
                </p>
                <h2 className="truncate text-lg font-semibold text-primary">
                  {composeMode === 'new'
                    ? 'Compose email'
                    : composeMode
                      ? composeSubject || 'Reply'
                      : selectedMessage?.subject || 'Email'}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsViewerFullscreen((value) => !value)}
                  className="rounded p-1.5 hover:bg-gray-100"
                  aria-label={isViewerFullscreen ? 'Exit viewer full mode' : 'Enter viewer full mode'}
                  title={isViewerFullscreen ? 'Exit full mode' : 'Full mode'}
                >
                  {isViewerFullscreen ? (
                    <HiOutlineArrowsPointingIn className="text-xl" />
                  ) : (
                    <HiOutlineArrowsPointingOut className="text-xl" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (composeMode) {
                      setComposeMode(null);
                      setIsViewerFullscreen(false);
                    } else {
                      closeDetail();
                    }
                  }}
                  className="rounded p-1.5 hover:bg-gray-100"
                  aria-label="Close"
                >
                  <HiOutlineXMark className="text-xl" />
                </button>
              </div>
            </div>

            <div className={`flex-1 overflow-y-auto bg-[#f8f9fb] p-4 ${isViewerFullscreen ? 'min-h-0' : ''}`}>
              {composeMode ? (
                <div className="mx-auto max-w-3xl space-y-4">
                  {composeMode === 'new' && (
                    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                          To
                        </label>
                        <input
                          type="email"
                          value={composeTo}
                          onChange={(e) => setComposeTo(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="recipient@example.com"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Cc (optional)
                        </label>
                        <input
                          type="text"
                          value={composeCc}
                          onChange={(e) => setComposeCc(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Subject
                        </label>
                        <input
                          type="text"
                          value={composeSubject}
                          onChange={(e) => setComposeSubject(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>
                  )}
                  {(composeMode === 'reply' || composeMode === 'replyAll') && (
                    <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 shadow-sm">
                      <span className="font-medium text-gray-500">To:</span> {composeTo}
                      {composeMode === 'replyAll' ? ' · Reply all' : ''}
                    </div>
                  )}
                  <EmailComposeEditor
                    html={composeHtml}
                    onChange={setComposeHtml}
                    attachments={composeAttachments}
                    onAttachmentsChange={setComposeAttachments}
                    includeSignature={includeSignature}
                    onIncludeSignatureChange={handleIncludeSignatureChange}
                    signatureHtml={signatureHtml}
                    onEditSignature={() => {
                      setSignatureDraft(signatureHtml);
                      setShowSignatureEditor(true);
                    }}
                    minHeightClass={isViewerFullscreen ? 'min-h-[360px]' : 'min-h-[220px]'}
                  />
                </div>
              ) : detailLoading ? (
                <p className="py-8 text-center text-gray-500">Loading message...</p>
              ) : selectedMessage ? (
                <div className="mx-auto max-w-3xl">
                  <EmailMessageView message={selectedMessage} />
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-gray-200 bg-white px-4 py-3">
              {composeMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => setComposeMode(null)}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={sending}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                  >
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </>
              ) : selectedMessage ? (
                <>
                  <button
                    type="button"
                    onClick={() => openReply(false)}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50"
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => openReply(true)}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-primary hover:bg-gray-50"
                  >
                    Reply all
                  </button>
                  <button
                    type="button"
                    onClick={() => selectedUid && requestDelete(selectedUid)}
                    className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {showSignatureEditor && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
            <div className="border-b border-gray-200 px-4 py-3">
              <h3 className="text-lg font-semibold text-primary">Edit email signature</h3>
              <p className="mt-1 text-xs text-gray-500">HTML is supported. Your signature is saved on this device.</p>
            </div>
            <div className="p-4">
              <textarea
                value={signatureDraft}
                onChange={(e) => setSignatureDraft(e.target.value)}
                rows={8}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-200 px-4 py-3">
              <button
                type="button"
                onClick={() => setShowSignatureEditor(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSignature}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
              >
                Save signature
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteConfirmUid != null}
        title="Delete email"
        message="Are you sure you want to delete this email? It will be removed from the current folder."
        warning="This action cannot be undone."
        confirmLabel="Delete email"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleteLoading}
        onConfirm={handleDeleteConfirm}
        onCancel={() => !deleteLoading && setDeleteConfirmUid(null)}
      />
    </div>
  );
};

export default Emails;
