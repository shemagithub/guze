import { API_BASE_URL } from '../config/api';
import { getAuthHeaders } from '../utils/auth';

export interface MailboxMessageSummary {
  uid: number;
  seq?: number;
  subject: string;
  from: string;
  to: string;
  date: string | null;
  seen: boolean;
  flagged: boolean;
  answered: boolean;
  messageId?: string | null;
}

export interface MailboxMessageDetail extends MailboxMessageSummary {
  cc?: string;
  bcc?: string;
  replyTo?: string;
  text: string;
  html: string;
  attachments: Array<{
    filename: string;
    contentType?: string;
    size?: number;
    cid?: string;
    content?: string;
    inline?: boolean;
  }>;
  references?: string[] | string;
  inReplyTo?: string | null;
}

export interface MailboxFolder {
  path: string;
  name: string;
  specialUse?: string | null;
  messages?: number | null;
  unseen?: number | null;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || 'Request failed');
  }
  return data as T;
}

export async function getMailboxStatus() {
  const res = await fetch(`${API_BASE_URL}/mailbox/status`, { headers: getAuthHeaders() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Could not connect to mailbox');
  }
  if (data.success === false) {
    const err = new Error(data.message || 'Could not connect to mailbox');
    (err as Error & { hint?: string }).hint = data.hint;
    throw err;
  }
  return data.data;
}

export async function listMailboxFolders() {
  const res = await fetch(`${API_BASE_URL}/mailbox/folders`, { headers: getAuthHeaders() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to list folders');
  }
  // Soft failure still returns fallback INBOX
  return (data.data || []) as MailboxFolder[];
}

export async function listMailboxMessages(params: {
  folder?: string;
  page?: number;
  limit?: number;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params.folder) query.set('folder', params.folder);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.search) query.set('search', params.search);

  const res = await fetch(`${API_BASE_URL}/mailbox/messages?${query.toString()}`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to fetch messages');
  }
  if (data.success === false) {
    const err = new Error(data.message || 'Failed to fetch messages');
    (err as Error & { hint?: string }).hint = data.hint;
    throw err;
  }
  return data.data as {
    folder: string;
    page: number;
    limit: number;
    total: number;
    messages: MailboxMessageSummary[];
  };
}

export async function getMailboxMessage(uid: number, folder = 'INBOX') {
  const res = await fetch(
    `${API_BASE_URL}/mailbox/messages/${uid}?folder=${encodeURIComponent(folder)}`,
    { headers: getAuthHeaders() }
  );
  const data = await parseJson<{ success: boolean; data: MailboxMessageDetail }>(res);
  return data.data;
}

export interface EmailAttachmentPayload {
  filename: string;
  contentType: string;
  content: string;
  cid?: string;
}

export async function sendMailboxMessage(payload: {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: EmailAttachmentPayload[];
}) {
  const res = await fetch(`${API_BASE_URL}/mailbox/send`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{
    success: boolean;
    data?: {
      messageId?: string;
      savedToSent?: boolean;
      sentFolder?: string | null;
      sentUid?: number | null;
      saveError?: string | null;
    };
  }>(res);
  return data.data || {};
}

export async function replyMailboxMessage(
  uid: number,
  payload: {
    folder?: string;
    text?: string;
    html?: string;
    replyAll?: boolean;
    attachments?: EmailAttachmentPayload[];
  }
) {
  const res = await fetch(`${API_BASE_URL}/mailbox/messages/${uid}/reply`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{
    success: boolean;
    data?: {
      messageId?: string;
      savedToSent?: boolean;
      sentFolder?: string | null;
      sentUid?: number | null;
      saveError?: string | null;
    };
  }>(res);
  return data.data || {};
}

export async function deleteMailboxMessage(uid: number, folder = 'INBOX') {
  const res = await fetch(
    `${API_BASE_URL}/mailbox/messages/${uid}?folder=${encodeURIComponent(folder)}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }
  );
  return parseJson(res);
}

export async function markMailboxMessageRead(uid: number, folder = 'INBOX', seen = true) {
  const res = await fetch(`${API_BASE_URL}/mailbox/messages/${uid}/read`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ folder, seen }),
  });
  return parseJson(res);
}
