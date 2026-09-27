import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HiOutlineArchiveBox,
  HiOutlineArrowPath,
  HiOutlineArrowsPointingIn,
  HiOutlineArrowsPointingOut,
  HiOutlineArrowUturnLeft,
  HiOutlineEnvelope,
  HiOutlineExclamationTriangle,
  HiOutlineInbox,
  HiOutlineMagnifyingGlass,
  HiOutlinePaperAirplane,
  HiOutlinePencilSquare,
  HiOutlineStar,
  HiOutlineTrash,
  HiOutlineXMark,
} from 'react-icons/hi2';
import { TablePaginationFooter, ConfirmDialog } from '../components';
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

type FolderItem = {
  path: string;
  name: string;
  unseen?: number | null;
  messages?: number | null;
  specialUse?: string | null;
};

const resolveSentFolderPath = (
  folderList: Array<{ path: string; name: string; specialUse?: string | null }>
) => {
  const bySpecial = folderList.find((folder) => folder.specialUse === '\\Sent');
  if (bySpecial) return bySpecial.path;
  const byName = folderList.find(
    (folder) =>
      folder.name?.toLowerCase() === 'sent' ||
      folder.name?.toLowerCase() === 'sent mail' ||
      folder.name?.toLowerCase() === 'sent items' ||
      /(^|\.|\/)sent(\s|$|mail|items)?$/i.test(folder.path)
  );
  return byName?.path || 'Sent';
};

const isSentFolder = (folder: FolderItem | string) => {
  if (typeof folder === 'string') {
    return /sent/i.test(folder);
  }
  return (
    folder.specialUse === '\\Sent' ||
    /sent/i.test(folder.path) ||
    /sent/i.test(folder.name || '')
  );
};

const matchesPendingSent = (
  message: MailboxMessageSummary,
  pending: MailboxMessageSummary
) => {
  if (pending.messageId && message.messageId && pending.messageId === message.messageId) {
    return true;
  }
  const sameSubject =
    (message.subject || '').trim().toLowerCase() ===
    (pending.subject || '').trim().toLowerCase();
  const sameTo =
    (message.to || '').trim().toLowerCase() === (pending.to || '').trim().toLowerCase();
  return sameSubject && sameTo;
};

const mergePendingSentMessage = (
  folder: string,
  messages: MailboxMessageSummary[],
  pending: MailboxMessageSummary | null
) => {
  if (!pending || !isSentFolder(folder)) return messages;
  const found = messages.some((message) => matchesPendingSent(message, pending));
  if (found) return messages.filter((message) => message.uid !== pending.uid);
  return [pending, ...messages.filter((message) => message.uid !== pending.uid)];
};

const isInboxFolder = (folder: FolderItem) =>
  folder.path.toUpperCase() === 'INBOX' || folder.specialUse === '\\Inbox';

const isTrashFolder = (folder: FolderItem) =>
  folder.specialUse === '\\Trash' || /trash|delete|bin/i.test(folder.path);

const isDraftsFolder = (folder: FolderItem) =>
  folder.specialUse === '\\Drafts' || /draft/i.test(folder.path);

const isSpamFolder = (folder: FolderItem) =>
  folder.specialUse === '\\Junk' || /spam|junk/i.test(folder.path);

const folderIcon = (folder: FolderItem) => {
  if (isInboxFolder(folder)) return HiOutlineInbox;
  if (isSentFolder(folder)) return HiOutlinePaperAirplane;
  if (isTrashFolder(folder)) return HiOutlineTrash;
  if (isDraftsFolder(folder)) return HiOutlinePencilSquare;
  if (isSpamFolder(folder)) return HiOutlineExclamationTriangle;
  if (/star|flag/i.test(folder.name || '')) return HiOutlineStar;
  if (/archive/i.test(folder.path)) return HiOutlineArchiveBox;
  return HiOutlineEnvelope;
};

const displayFolderName = (folder: FolderItem) => {
  if (isInboxFolder(folder)) return 'Inbox';
  if (isSentFolder(folder)) return 'Sent';
  if (isTrashFolder(folder)) return 'Trash';
  if (isDraftsFolder(folder)) return 'Drafts';
  if (isSpamFolder(folder)) return 'Spam';
  return folder.name || folder.path;
};

const formatListDate = (value: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) return `${Math.max(diffMins, 1)}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24 && date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const extractDisplayName = (raw: string) => {
  if (!raw) return 'Unknown';
  const match = raw.match(/^"?([^"<]+)"?\s*</);
  if (match?.[1]?.trim()) return match[1].trim();
  const email = raw.match(/[\w.+-]+@[\w.-]+/);
  if (email) return email[0].split('@')[0];
  return raw.split(',')[0].trim() || 'Unknown';
};

const extractEmail = (raw: string) => {
  if (!raw) return '';
  const match = raw.match(/[\w.+-]+@[\w.-]+/);
  return match?.[0] || raw;
};

const avatarInitials = (raw: string) => {
  const name = extractDisplayName(raw);
  const parts = name.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

const parseAddressList = (value: string) =>
  value
    .split(/[,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);

const joinAddressList = (items: string[]) => items.join(', ');

const addAddressToList = (current: string, next: string) => {
  const cleaned = next.trim().replace(/[,;]+$/g, '');
  if (!cleaned) return current;
  const existing = parseAddressList(current);
  if (existing.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
    return current;
  }
  return joinAddressList([...existing, cleaned]);
};

const removeAddressFromList = (current: string, target: string) =>
  joinAddressList(
    parseAddressList(current).filter((item) => item.toLowerCase() !== target.toLowerCase())
  );

const Emails = () => {
  const { settings } = useCompanySettings();
  const companyName = settings?.companyName || 'Guze Kustomz';
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [activeFolder, setActiveFolder] = useState('INBOX');
  const [messages, setMessages] = useState<MailboxMessageSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mailboxUser, setMailboxUser] = useState('');
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<MailboxMessageDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [composeMode, setComposeMode] = useState<ComposeMode>(null);
  const [composeTo, setComposeTo] = useState('');
  const [composeCc, setComposeCc] = useState('');
  const [composeBcc, setComposeBcc] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [showCcField, setShowCcField] = useState(false);
  const [showBccField, setShowBccField] = useState(false);
  const [toDraft, setToDraft] = useState('');
  const [ccDraft, setCcDraft] = useState('');
  const [bccDraft, setBccDraft] = useState('');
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
  const [mobilePane, setMobilePane] = useState<'list' | 'reader'>('list');
  const pendingSentRef = useRef<MailboxMessageSummary | null>(null);
  const sentFolderHintRef = useRef<string | null>(null);

  const activeFolderMeta = useMemo(
    () => folders.find((f) => f.path === activeFolder) || { path: activeFolder, name: activeFolder },
    [folders, activeFolder]
  );
  const viewingSent = isSentFolder(activeFolderMeta);

  const loadStatus = useCallback(async () => {
    try {
      const status = await getMailboxStatus();
      setMailboxUser(status.user);
      setError(null);
    } catch (e) {
      const hint = (e as Error & { hint?: string })?.hint;
      const msg = e instanceof Error ? e.message : 'Could not connect to mailbox';
      setError(hint ? `${msg} ${hint}` : msg);
    }
  }, []);

  const loadFolders = useCallback(async () => {
    try {
      const data = await listMailboxFolders();
      const preferred = data.filter((f) =>
        ['INBOX', 'Sent', 'Drafts', 'Trash', 'Spam', 'Junk', 'Archive', 'Starred'].some((name) =>
          `${f.path} ${f.name} ${f.specialUse || ''}`.toUpperCase().includes(name.toUpperCase())
        )
      );
      const next = preferred.length ? preferred : data.slice(0, 10);
      setFolders(next);
      return next;
    } catch {
      const fallback = [{ path: 'INBOX', name: 'INBOX' }];
      setFolders(fallback);
      return fallback;
    }
  }, []);

  const loadMessages = useCallback(
    async (folderOverride?: string, options?: { page?: number; keepSelection?: boolean }) => {
      const folder = folderOverride ?? activeFolder;
      const pageToLoad = options?.page ?? (folderOverride ? 1 : page);
      try {
        setLoading(true);
        setError(null);
        const data = await listMailboxMessages({
          folder,
          page: pageToLoad,
          limit: rowsPerPage,
          search: searchTerm.trim() || undefined,
        });

        const pending = pendingSentRef.current;
        const merged = mergePendingSentMessage(folder, data.messages, pending);
        if (pending && isSentFolder(folder)) {
          const foundOnServer = data.messages.some((message) =>
            matchesPendingSent(message, pending)
          );
          if (foundOnServer) {
            pendingSentRef.current = null;
          }
        }

        setMessages(merged);
        setTotal(Math.max(data.total, merged.length));
        if (!options?.keepSelection) {
          const stillSelected =
            selectedUid != null && merged.some((m) => m.uid === selectedUid);
          if (!stillSelected) {
            setSelectedUid(null);
            setSelectedMessage(null);
          }
        }
        return { ...data, messages: merged };
      } catch (e) {
        // If the preferred Sent path fails, try other Sent candidates once
        if (isSentFolder(folder) && !options?.page) {
          const candidates = folders
            .filter((item) => isSentFolder(item))
            .map((item) => item.path)
            .filter((path) => path !== folder);
          for (const candidate of candidates) {
            try {
              const data = await listMailboxMessages({
                folder: candidate,
                page: 1,
                limit: rowsPerPage,
                search: searchTerm.trim() || undefined,
              });
              sentFolderHintRef.current = candidate;
              setActiveFolder(candidate);
              const pending = pendingSentRef.current;
              const merged = mergePendingSentMessage(candidate, data.messages, pending);
              setMessages(merged);
              setTotal(Math.max(data.total, merged.length));
              setError(null);
              return { ...data, messages: merged, folder: candidate };
            } catch {
              // try next
            }
          }
        }

        // Still show pending sent row even when IMAP list fails
        const pending = pendingSentRef.current;
        if (pending && isSentFolder(folder)) {
          setMessages([pending]);
          setTotal(1);
          setError(e instanceof Error ? e.message : 'Failed to load emails');
          return { folder, page: 1, limit: rowsPerPage, total: 1, messages: [pending] };
        }

        setError(e instanceof Error ? e.message : 'Failed to load emails');
        setMessages([]);
        setTotal(0);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [activeFolder, page, rowsPerPage, searchTerm, selectedUid, folders]
  );

  useEffect(() => {
    loadStatus();
    loadFolders();
  }, [loadStatus, loadFolders]);

  useEffect(() => {
    setSignatureHtml(getStoredSignature(companyName));
  }, [companyName]);

  useEffect(() => {
    void loadMessages(undefined, { keepSelection: true });
  }, [activeFolder, page, rowsPerPage, searchTerm]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isFullMode) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFullMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullMode]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(null), 4000);
    return () => clearTimeout(timer);
  }, [success]);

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

  const openMessage = async (uid: number) => {
    setSelectedUid(uid);
    setDetailLoading(true);
    setComposeMode(null);
    setMobilePane('reader');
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
    setMobilePane('list');
  };

  const switchFolder = (path: string) => {
    if (path === activeFolder) {
      void loadMessages(path);
      return;
    }
    setActiveFolder(path);
    setPage(1);
    setSelectedUid(null);
    setSelectedMessage(null);
    setComposeMode(null);
    setMobilePane('list');
  };

  const openCompose = () => {
    setComposeMode('new');
    setComposeTo('');
    setComposeCc('');
    setComposeBcc('');
    setComposeSubject('');
    setToDraft('');
    setCcDraft('');
    setBccDraft('');
    setShowCcField(false);
    setShowBccField(false);
    resetCompose();
    setSelectedMessage(null);
    setSelectedUid(null);
    setMobilePane('reader');
  };

  const openReply = (replyAll = false) => {
    if (!selectedMessage) return;
    setComposeMode(replyAll ? 'replyAll' : 'reply');
    setComposeTo(selectedMessage.replyTo || selectedMessage.from);
    setComposeCc(replyAll && selectedMessage.cc ? selectedMessage.cc : '');
    setComposeBcc('');
    setToDraft('');
    setCcDraft('');
    setBccDraft('');
    setShowCcField(Boolean(replyAll && selectedMessage.cc));
    setShowBccField(false);
    setComposeSubject(
      selectedMessage.subject.startsWith('Re:')
        ? selectedMessage.subject
        : `Re: ${selectedMessage.subject}`
    );
    resetCompose();
    setMobilePane('reader');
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

  const syncSentFolder = async (sentFolder: string) => {
    sentFolderHintRef.current = sentFolder;
    setActiveFolder(sentFolder);
    setPage(1);
    setSearchTerm('');
    setSearchInput('');
    setComposeMode(null);
    setSelectedUid(null);
    setSelectedMessage(null);
    setMobilePane('list');

    let data = await loadMessages(sentFolder, { page: 1 });

    // IMAP can lag briefly after append — retry so Sent shows the new mail
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const pending = pendingSentRef.current;
      const hasPendingVisible =
        pending && data?.messages?.some((message) => message.uid === pending.uid);
      const hasServerCopy =
        pending &&
        data?.messages?.some(
          (message) => message.uid > 0 && matchesPendingSent(message, pending)
        );
      if (hasServerCopy || (!pending && data?.messages?.length)) break;
      if (!hasPendingVisible && !data?.messages?.length) {
        await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
        data = await loadMessages(sentFolderHintRef.current || sentFolder, { page: 1 });
      } else if (pending && !hasServerCopy) {
        await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
        data = await loadMessages(sentFolderHintRef.current || sentFolder, { page: 1 });
      } else {
        break;
      }
    }

    await loadFolders();
    return data;
  };

  const handleSend = async () => {
    const flushedTo = toDraft.trim()
      ? addAddressToList(composeTo, toDraft)
      : composeTo;
    const flushedCc = ccDraft.trim()
      ? addAddressToList(composeCc, ccDraft)
      : composeCc;
    const flushedBcc = bccDraft.trim()
      ? addAddressToList(composeBcc, bccDraft)
      : composeBcc;

    if (toDraft.trim()) {
      setComposeTo(flushedTo);
      setToDraft('');
    }
    if (ccDraft.trim()) {
      setComposeCc(flushedCc);
      setCcDraft('');
    }
    if (bccDraft.trim()) {
      setComposeBcc(flushedBcc);
      setBccDraft('');
    }

    const rawHtml = includeSignature
      ? appendSignature(stripSignature(composeHtml), signatureHtml)
      : stripSignature(composeHtml);
    const bodyHtml = prepareHtmlForSend(rawHtml);

    if (composeMode === 'new' && (!flushedTo.trim() || !composeSubject.trim())) {
      setError('To and subject are required');
      return;
    }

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

      let sendResult: {
        savedToSent?: boolean;
        sentFolder?: string | null;
        messageId?: string;
        saveError?: string | null;
      } = {};
      const outboundTo =
        flushedTo.trim() ||
        (selectedMessage ? selectedMessage.replyTo || selectedMessage.from : '');
      const outboundSubject =
        composeSubject.trim() || selectedMessage?.subject || '(No subject)';

      if (composeMode === 'new') {
        sendResult = await sendMailboxMessage({
          to: outboundTo,
          cc: flushedCc.trim() || undefined,
          bcc: flushedBcc.trim() || undefined,
          subject: outboundSubject,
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
        sendResult.sentFolder ||
        sentFolderHintRef.current ||
        resolveSentFolderPath(updatedFolders || folders);

      const optimistic: MailboxMessageSummary = {
        uid: -Date.now(),
        subject: outboundSubject,
        from: mailboxUser || companyName,
        to: outboundTo,
        date: new Date().toISOString(),
        seen: true,
        flagged: false,
        answered: false,
        messageId: sendResult.messageId || null,
      };
      pendingSentRef.current = optimistic;

      setComposeHtml('');
      setComposeAttachments([]);

      await syncSentFolder(sentFolder);

      if (sendResult.savedToSent) {
        setSuccess('Email sent — saved to Sent');
      } else {
        setSuccess('Email sent');
        if (sendResult.saveError) {
          setError(`Sent folder sync failed: ${sendResult.saveError}`);
        } else {
          setError(
            'Email was sent, but saving to Sent folder failed. It still appears below until sync succeeds.'
          );
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send email');
    } finally {
      setSending(false);
    }
  };

  const requestDelete = (uid: number) => {
    if (uid < 0) return;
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
      await loadMessages(activeFolder, { keepSelection: false });
      await loadFolders();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete email');
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage));
  const unreadCount = useMemo(
    () => messages.filter((m) => !m.seen).length,
    [messages]
  );

  const shellClass = isFullMode
    ? 'fixed inset-0 z-[200] flex flex-col bg-[#f8f9fb]'
    : 'flex h-[calc(100vh-11rem)] min-h-[560px] flex-col overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-guze';

  return (
    <div className={shellClass}>
      {/* Top bar */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-primary/10 bg-white px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-primary sm:text-xl">Email</h1>
          <p className="truncate text-xs text-gray-500">
            {mailboxUser ? mailboxUser : 'IMAP mailbox'}
            {isFullMode ? ' · Full mode' : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFullMode((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-primary/15 bg-white text-primary hover:bg-primary/5"
            title={isFullMode ? 'Exit full mode' : 'Full mode'}
          >
            {isFullMode ? (
              <HiOutlineArrowsPointingIn className="text-lg" />
            ) : (
              <HiOutlineArrowsPointingOut className="text-lg" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              void loadStatus();
              void loadFolders();
              void loadMessages(activeFolder, { keepSelection: true });
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-primary/15 bg-white text-primary hover:bg-primary/5"
            title="Refresh"
          >
            <HiOutlineArrowPath className="text-lg" />
          </button>
          <button
            type="button"
            onClick={openCompose}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            <HiOutlinePencilSquare className="text-base" />
            <span className="hidden sm:inline">Compose</span>
          </button>
        </div>
      </div>

      {(error || success) && (
        <div className="shrink-0 px-4 pt-3 sm:px-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {error}
              <button type="button" className="ml-2 underline" onClick={() => setError(null)}>
                Dismiss
              </button>
            </div>
          )}
          {success && (
            <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
              {success}
            </div>
          )}
        </div>
      )}

      {/* 3-pane body */}
      <div className="grid min-h-0 flex-1 lg:grid-cols-[220px_minmax(280px,360px)_1fr]">
        {/* Folders */}
        <aside className="hidden min-h-0 flex-col border-r border-primary/10 bg-[#fafafc] lg:flex">
          <div className="border-b border-primary/10 px-4 py-4">
            <div className="inline-flex w-full items-center justify-between rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm">
              <span className="truncate">{companyName}</span>
              <HiOutlineEnvelope className="shrink-0 opacity-80" />
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Folders
            </p>
            <ul className="space-y-0.5">
              {folders.map((folder) => {
                const Icon = folderIcon(folder);
                const active = activeFolder === folder.path;
                return (
                  <li key={folder.path}>
                    <button
                      type="button"
                      onClick={() => switchFolder(folder.path)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                        active
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-gray-700 hover:bg-primary/5 hover:text-primary'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className={`shrink-0 text-base ${active ? 'text-accent' : ''}`} />
                        <span className="truncate font-medium">{displayFolderName(folder)}</span>
                      </span>
                      {folder.unseen ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'
                          }`}
                        >
                          {folder.unseen}
                        </span>
                      ) : folder.messages != null && isSentFolder(folder) ? (
                        <span
                          className={`text-[10px] font-medium ${
                            active ? 'text-white/70' : 'text-gray-400'
                          }`}
                        >
                          {folder.messages}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {mailboxUser ? (
            <div className="border-t border-primary/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  {avatarInitials(mailboxUser)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-primary">Mailbox</p>
                  <p className="truncate text-[11px] text-gray-500">{mailboxUser}</p>
                </div>
              </div>
            </div>
          ) : null}
        </aside>

        {/* Message list */}
        <section
          className={`min-h-0 flex-col border-r border-primary/10 bg-white ${
            mobilePane === 'list' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="shrink-0 border-b border-primary/10 px-4 py-3">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-primary">
                {displayFolderName(activeFolderMeta)}
              </h2>
              <p className="text-[11px] text-gray-400">
                {total} message{total === 1 ? '' : 's'}
                {unreadCount > 0 ? ` · ${unreadCount} unread` : ''}
              </p>
            </div>

            {/* Mobile folder chips */}
            <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
              {folders.map((folder) => (
                <button
                  key={folder.path}
                  type="button"
                  onClick={() => switchFolder(folder.path)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                    activeFolder === folder.path
                      ? 'bg-primary text-white'
                      : 'bg-secondary text-primary'
                  }`}
                >
                  {displayFolderName(folder)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <HiOutlineMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSearchTerm(searchInput);
                      setPage(1);
                    }
                  }}
                  placeholder="Search mail..."
                  className="h-10 w-full rounded-xl border border-gray-200 bg-[#f8f9fb] pl-9 pr-3 text-sm text-gray-800 outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/15"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm(searchInput);
                  setPage(1);
                }}
                className="inline-flex h-10 items-center rounded-xl bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/15"
              >
                Search
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <p className="px-4 py-10 text-center text-sm text-gray-500">Loading emails...</p>
            ) : messages.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <HiOutlineEnvelope className="mx-auto mb-2 text-3xl text-primary/30" />
                <p className="text-sm font-medium text-gray-600">No emails in this folder</p>
                {viewingSent ? (
                  <p className="mt-1 text-xs text-gray-400">
                    Sent messages appear here after you send mail
                  </p>
                ) : null}
              </div>
            ) : (
              <ul>
                {messages.map((message) => {
                  const selected = selectedUid === message.uid;
                  const party = viewingSent ? message.to || message.from : message.from;
                  return (
                    <li key={message.uid}>
                      <button
                        type="button"
                        onClick={() => {
                          if (message.uid < 0) return;
                          void openMessage(message.uid);
                        }}
                        className={`relative w-full border-b border-gray-100 px-4 py-3.5 text-left transition-colors ${
                          selected
                            ? 'bg-primary/5'
                            : 'hover:bg-[#fafafc]'
                        } ${!message.seen ? 'bg-secondary/40' : ''}`}
                      >
                        {selected ? (
                          <span className="absolute inset-y-0 left-0 w-1 bg-primary" />
                        ) : null}
                        <div className="flex items-start gap-3">
                          <div className="relative mt-0.5 shrink-0">
                            {!message.seen ? (
                              <span className="absolute -left-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" />
                            ) : null}
                            <div
                              className={`flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold ${
                                selected
                                  ? 'bg-primary text-white'
                                  : 'bg-secondary text-primary'
                              }`}
                            >
                              {avatarInitials(party)}
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`truncate text-sm ${
                                  !message.seen
                                    ? 'font-bold text-primary'
                                    : 'font-semibold text-gray-800'
                                }`}
                              >
                                {extractDisplayName(party)}
                              </p>
                              <span className="shrink-0 text-[11px] text-gray-400">
                                {formatListDate(message.date)}
                              </span>
                            </div>
                            <p
                              className={`mt-0.5 truncate text-sm ${
                                !message.seen ? 'font-semibold text-gray-900' : 'text-gray-700'
                              }`}
                            >
                              {message.subject}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-gray-400">
                              {viewingSent
                                ? `To: ${extractEmail(message.to) || '—'}`
                                : extractEmail(message.from)}
                            </p>
                          </div>
                          {message.flagged ? (
                            <HiOutlineStar className="mt-1 shrink-0 text-accent" />
                          ) : null}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="shrink-0 border-t border-primary/10 bg-[#fafafc]">
            <TablePaginationFooter
              compact
              currentPage={page}
              totalPages={totalPages}
              pageSize={rowsPerPage}
              totalItems={total}
              pageSizeOptions={[10, 20, 30, 50]}
              onPageChange={setPage}
              onPageSizeChange={(value) => {
                setRowsPerPage(value);
                setPage(1);
              }}
            />
          </div>
        </section>

        {/* Reading / compose pane */}
        <section
          className={`min-h-0 flex-col bg-[#f8f9fb] ${
            mobilePane === 'reader' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {composeMode ? (
            <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
              <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-[0_12px_40px_rgba(44,44,108,0.12)]">
                {/* Compose header */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden"
                      onClick={() => {
                        setComposeMode(null);
                        setMobilePane('list');
                      }}
                    >
                      <HiOutlineXMark className="text-xl" />
                    </button>
                    <p className="truncate text-sm font-semibold text-primary">
                      {composeMode === 'new' ? 'New message' : composeSubject || 'Reply'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setIsFullMode((v) => !v)}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
                      title={isFullMode ? 'Exit full mode' : 'Full mode'}
                    >
                      {isFullMode ? (
                        <HiOutlineArrowsPointingIn className="text-lg" />
                      ) : (
                        <HiOutlineArrowsPointingOut className="text-lg" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setComposeMode(null);
                        if (!selectedMessage) setMobilePane('list');
                      }}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
                      aria-label="Close compose"
                    >
                      <HiOutlineXMark className="text-xl" />
                    </button>
                  </div>
                </div>

                {/* From */}
                <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 px-4 py-2.5">
                  <span className="w-14 shrink-0 text-xs font-medium text-gray-400">From</span>
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                      {avatarInitials(mailboxUser || companyName)}
                    </div>
                    <span className="truncate text-sm text-gray-800">
                      {mailboxUser || 'Mailbox'}
                    </span>
                  </div>
                </div>

                {/* To + chips */}
                <div className="flex shrink-0 items-start gap-3 border-b border-gray-100 px-4 py-2.5">
                  <span className="mt-1.5 w-14 shrink-0 text-xs font-medium text-gray-400">To</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {parseAddressList(composeTo).map((address) => (
                        <span
                          key={address}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/10 bg-secondary px-2 py-1 text-xs text-primary"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-white">
                            {avatarInitials(address)}
                          </span>
                          <span className="truncate">{address}</span>
                          <button
                            type="button"
                            onClick={() => setComposeTo((prev) => removeAddressFromList(prev, address))}
                            className="rounded-full p-0.5 hover:bg-primary/10"
                            aria-label={`Remove ${address}`}
                          >
                            <HiOutlineXMark className="text-sm" />
                          </button>
                        </span>
                      ))}
                      <input
                        type="text"
                        value={toDraft}
                        onChange={(e) => setToDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
                            e.preventDefault();
                            setComposeTo((prev) => addAddressToList(prev, toDraft));
                            setToDraft('');
                          } else if (e.key === 'Backspace' && !toDraft) {
                            const list = parseAddressList(composeTo);
                            if (list.length) {
                              setComposeTo(joinAddressList(list.slice(0, -1)));
                            }
                          }
                        }}
                        onBlur={() => {
                          if (!toDraft.trim()) return;
                          setComposeTo((prev) => addAddressToList(prev, toDraft));
                          setToDraft('');
                        }}
                        className="min-w-[8rem] flex-1 border-0 bg-transparent py-1 text-sm text-gray-800 outline-none placeholder:text-gray-300"
                        placeholder={composeTo ? '' : 'Recipients'}
                      />
                    </div>
                  </div>
                  <div className="mt-1.5 flex shrink-0 gap-2">
                    {!showCcField && (
                      <button
                        type="button"
                        onClick={() => setShowCcField(true)}
                        className="text-xs font-semibold text-primary/70 hover:text-primary"
                      >
                        Cc
                      </button>
                    )}
                    {!showBccField && (
                      <button
                        type="button"
                        onClick={() => setShowBccField(true)}
                        className="text-xs font-semibold text-primary/70 hover:text-primary"
                      >
                        Bcc
                      </button>
                    )}
                  </div>
                </div>

                {showCcField && (
                  <div className="flex shrink-0 items-start gap-3 border-b border-gray-100 px-4 py-2.5">
                    <span className="mt-1.5 w-14 shrink-0 text-xs font-medium text-gray-400">Cc</span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                      {parseAddressList(composeCc).map((address) => (
                        <span
                          key={address}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/10 bg-secondary px-2 py-1 text-xs text-primary"
                        >
                          <span className="truncate">{address}</span>
                          <button
                            type="button"
                            onClick={() => setComposeCc((prev) => removeAddressFromList(prev, address))}
                            className="rounded-full p-0.5 hover:bg-primary/10"
                          >
                            <HiOutlineXMark className="text-sm" />
                          </button>
                        </span>
                      ))}
                      <input
                        type="text"
                        value={ccDraft}
                        onChange={(e) => setCcDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
                            e.preventDefault();
                            setComposeCc((prev) => addAddressToList(prev, ccDraft));
                            setCcDraft('');
                          }
                        }}
                        onBlur={() => {
                          if (!ccDraft.trim()) return;
                          setComposeCc((prev) => addAddressToList(prev, ccDraft));
                          setCcDraft('');
                        }}
                        className="min-w-[8rem] flex-1 border-0 bg-transparent py-1 text-sm outline-none placeholder:text-gray-300"
                        placeholder="Cc recipients"
                        autoFocus
                      />
                    </div>
                  </div>
                )}

                {showBccField && (
                  <div className="flex shrink-0 items-start gap-3 border-b border-gray-100 px-4 py-2.5">
                    <span className="mt-1.5 w-14 shrink-0 text-xs font-medium text-gray-400">Bcc</span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                      {parseAddressList(composeBcc).map((address) => (
                        <span
                          key={address}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/10 bg-secondary px-2 py-1 text-xs text-primary"
                        >
                          <span className="truncate">{address}</span>
                          <button
                            type="button"
                            onClick={() => setComposeBcc((prev) => removeAddressFromList(prev, address))}
                            className="rounded-full p-0.5 hover:bg-primary/10"
                          >
                            <HiOutlineXMark className="text-sm" />
                          </button>
                        </span>
                      ))}
                      <input
                        type="text"
                        value={bccDraft}
                        onChange={(e) => setBccDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
                            e.preventDefault();
                            setComposeBcc((prev) => addAddressToList(prev, bccDraft));
                            setBccDraft('');
                          }
                        }}
                        onBlur={() => {
                          if (!bccDraft.trim()) return;
                          setComposeBcc((prev) => addAddressToList(prev, bccDraft));
                          setBccDraft('');
                        }}
                        className="min-w-[8rem] flex-1 border-0 bg-transparent py-1 text-sm outline-none placeholder:text-gray-300"
                        placeholder="Bcc recipients"
                        autoFocus
                      />
                    </div>
                  </div>
                )}

                {/* Subject */}
                <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 px-4 py-2.5">
                  <span className="w-14 shrink-0 text-xs font-medium text-gray-400">Subject</span>
                  <input
                    type="text"
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    className="min-w-0 flex-1 border-0 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-300"
                    placeholder="Subject"
                  />
                </div>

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
                  onDiscard={() => {
                    setComposeMode(null);
                    if (!selectedMessage) setMobilePane('list');
                  }}
                  minHeightClass="min-h-[220px]"
                  footerActions={
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setComposeMode(null);
                          if (!selectedMessage) setMobilePane('list');
                        }}
                        className="rounded-full px-3 py-2 text-xs font-semibold text-primary/70 hover:bg-primary/5 hover:text-primary"
                      >
                        Discard
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSend()}
                        disabled={sending}
                        className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark disabled:opacity-60"
                      >
                        <HiOutlinePaperAirplane className="text-base" />
                        {sending ? 'Sending...' : 'Send'}
                      </button>
                    </>
                  }
                />
              </div>
            </div>
          ) : selectedMessage || detailLoading ? (
            <>
              <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-primary/10 bg-white px-3 py-2">
                <button
                  type="button"
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden"
                  onClick={() => setMobilePane('list')}
                  title="Back to list"
                >
                  <HiOutlineXMark className="text-lg" />
                </button>
                <button
                  type="button"
                  onClick={() => openReply(false)}
                  disabled={!selectedMessage}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-primary hover:bg-primary/5 disabled:opacity-40"
                >
                  <HiOutlineArrowUturnLeft />
                  Reply
                </button>
                <button
                  type="button"
                  onClick={() => openReply(true)}
                  disabled={!selectedMessage}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-primary hover:bg-primary/5 disabled:opacity-40"
                >
                  Reply all
                </button>
                <button
                  type="button"
                  onClick={() => selectedUid != null && requestDelete(selectedUid)}
                  disabled={selectedUid == null || selectedUid < 0}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-40"
                >
                  <HiOutlineTrash />
                  Delete
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {detailLoading ? (
                  <p className="py-12 text-center text-sm text-gray-500">Loading message...</p>
                ) : selectedMessage ? (
                  <div className="mx-auto max-w-3xl">
                    <h2 className="mb-4 text-xl font-bold text-primary sm:text-2xl">
                      {selectedMessage.subject}
                    </h2>
                    <EmailMessageView message={selectedMessage} compact />
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
                <HiOutlineEnvelope className="text-3xl text-primary" />
              </div>
              <p className="text-base font-semibold text-primary">Select a message</p>
              <p className="mt-1 max-w-xs text-sm text-gray-500">
                Choose an email from the list, or compose a new one.
              </p>
              <button
                type="button"
                onClick={openCompose}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                <HiOutlinePencilSquare />
                Compose
              </button>
            </div>
          )}
        </section>
      </div>

      {showSignatureEditor && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="border-b border-gray-200 px-4 py-3">
              <h3 className="text-lg font-semibold text-primary">Edit email signature</h3>
              <p className="mt-1 text-xs text-gray-500">
                HTML is supported. Your signature is saved on this device.
              </p>
            </div>
            <div className="p-4">
              <textarea
                value={signatureDraft}
                onChange={(e) => setSignatureDraft(e.target.value)}
                rows={8}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 font-mono text-xs focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-200 px-4 py-3">
              <button
                type="button"
                onClick={() => setShowSignatureEditor(false)}
                className="rounded-xl border border-gray-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSignature}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white"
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
