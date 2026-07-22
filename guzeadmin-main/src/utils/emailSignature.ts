const SIGNATURE_KEY = 'guze_admin_email_signature';
const INCLUDE_SIGNATURE_KEY = 'guze_admin_email_include_signature';

export function getDefaultSignature(companyName = 'Guze Kustomz') {
  return `<div data-email-signature="true" style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;color:#374151;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;">
  <p style="margin:0 0 4px;">Best regards,</p>
  <p style="margin:0;font-weight:600;">${companyName} Support</p>
  <p style="margin:4px 0 0;color:#6b7280;">support@guzekustomz.com</p>
</div>`;
}

export function getStoredSignature(companyName?: string) {
  try {
    const stored = localStorage.getItem(SIGNATURE_KEY);
    if (stored?.trim()) return stored;
  } catch {}
  return getDefaultSignature(companyName);
}

export function saveSignature(html: string) {
  localStorage.setItem(SIGNATURE_KEY, html);
}

export function getIncludeSignaturePreference() {
  try {
    return localStorage.getItem(INCLUDE_SIGNATURE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function saveIncludeSignaturePreference(value: boolean) {
  localStorage.setItem(INCLUDE_SIGNATURE_KEY, value ? 'true' : 'false');
}

export function stripSignature(html: string) {
  return String(html || '').replace(
    /<div[^>]*data-email-signature=["']true["'][^>]*>[\s\S]*?<\/div>/gi,
    ''
  );
}

export function appendSignature(html: string, signatureHtml: string) {
  const base = stripSignature(html).trim();
  if (!signatureHtml.trim()) return base;
  return base ? `${base}<br/><br/>${signatureHtml}` : signatureHtml;
}

export function htmlToPlainText(html: string) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function isHtmlEmpty(html: string) {
  return !htmlToPlainText(html);
}

/** Replace inline image data URLs with cid: refs for SMTP (browser cannot load cid:). */
export function prepareHtmlForSend(html: string) {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;

  wrapper.querySelectorAll('img[data-inline-cid]').forEach((node) => {
    const cid = node.getAttribute('data-inline-cid');
    if (cid) node.setAttribute('src', `cid:${cid}`);
  });

  // Legacy compose HTML that already used cid: in src — leave as-is for send
  return wrapper.innerHTML;
}

/** Replace cid: image refs with data URLs for in-app preview. */
export function prepareHtmlForPreview(html: string, attachments: Array<{ cid?: string; contentType?: string; content?: string }> = []) {
  if (!html) return html;

  let result = html;
  const cidMap = new Map<string, string>();

  for (const file of attachments) {
    if (!file.cid || !file.content) continue;
    const normalized = String(file.cid).replace(/^<|>$/g, '');
    const dataUrl = `data:${file.contentType || 'application/octet-stream'};base64,${file.content}`;
    cidMap.set(normalized.toLowerCase(), dataUrl);
    cidMap.set(String(file.cid).toLowerCase(), dataUrl);
  }

  result = result.replace(/src=["']cid:([^"']+)["']/gi, (match, cidRef) => {
    const key = String(cidRef).replace(/^<|>$/g, '').toLowerCase();
    return cidMap.has(key) ? `src="${cidMap.get(key)}"` : match;
  });

  return result;
}
