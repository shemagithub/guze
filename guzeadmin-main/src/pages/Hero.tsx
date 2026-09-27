import { API_BASE_URL, HERO_IMAGE_BASE } from '../config/api';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GuzeAddButton } from '../components';
import { useConfirmDialog } from '../hooks/useConfirmDialog';

const API = `${API_BASE_URL}/hero`;

type HeroItem = {
  id: number;
  title: string;
  description: string | null;
  image_title: string | null;
  images: string[] | string;
  created_at: string;
  updated_at: string;
};

function heroImageSrc(file: string, cacheKey?: string | number) {
  const clean = String(file || '').replace(/^\/+/, '');
  if (!clean) return '';
  const base = `${HERO_IMAGE_BASE}${clean}`;
  const v = cacheKey ?? clean;
  return `${base}${base.includes('?') ? '&' : '?'}v=${encodeURIComponent(String(v))}`;
}

export default function Hero() {
  const [items, setItems] = useState<HeroItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HeroItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageTitle, setImageTitle] = useState('');
  const { confirm, confirmDialog } = useConfirmDialog();
  const fileInputRefs = [
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
  ];
  const [files, setFiles] = useState<(File | null)[]>([null, null, null, null, null]);
  const [fileTitles, setFileTitles] = useState<string[]>(['', '', '', '', '']);
  const [previewUrls, setPreviewUrls] = useState<(string | null)[]>([null, null, null, null, null]);

  const parsedItems = useMemo(() => items.map(i => ({
    ...i,
    images: Array.isArray(i.images) ? i.images : (safeParseArray(i.images) || [])
  })), [items]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch(API);
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || 'Failed');
      setItems(data.data || []);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const urls = files.map((f) => (f ? URL.createObjectURL(f) : null));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((u) => u && URL.revokeObjectURL(u));
    };
  }, [files]);

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setImageTitle('');
    setFiles([null, null, null, null, null]);
    setFileTitles(['', '', '', '', '']);
    fileInputRefs.forEach(ref => { if (ref.current) ref.current.value = ''; });
  };

  const openCreate = () => { resetForm(); setFormOpen(true); };
  const openEdit = (item: HeroItem) => {
    setEditing(item);
    setTitle(item.title || '');
    setDescription(item.description || '');
    setImageTitle(item.image_title || '');
    setFiles([null, null, null, null, null]);
    setFileTitles(['', '', '', '', '']);
    fileInputRefs.forEach(ref => { if (ref.current) ref.current.value = ''; });
    setFormOpen(true);
  };

  const onSelectFileAt = (slot: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setFiles(prev => {
      const copy = [...prev];
      copy[slot] = f;
      return copy;
    });
  };

  const onChangeFileTitle = (idx: number, value: string) => {
    setFileTitles(prev => {
      const copy = [...prev];
      copy[idx] = value;
      return copy;
    });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) { alert('Please log in'); return; }
    try {
      setSaving(true);
      const fd = new FormData();
      fd.append('title', title);
      if (description) fd.append('description', description);
      if (imageTitle) fd.append('imageTitle', imageTitle);
      if (editing) {
        const keepRaw = Array.isArray(editing.images) ? editing.images : safeParseArray(editing.images) || [];
        const keep = keepRaw.map((it: any) => typeof it === 'string' ? ({ file: it, title: '' }) : it).filter(Boolean);
        fd.append('keepImages', JSON.stringify(keep));
      }
      files.forEach((f, idx) => { if (f) fd.append(`image${idx + 1}`, f); });
      fileTitles.forEach((t, idx) => { if (t) fd.append(`imagetitle${idx + 1}`, t); });

      const res = await fetch(editing ? `${API}/${editing.id}` : API, {
        method: editing ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || 'Save failed');

      // Prefer server payload so new filenames (after compression rename) show immediately
      if (data.data) {
        setItems(prev => {
          const next = editing
            ? prev.map(item => (item.id === editing.id ? data.data : item))
            : [data.data, ...prev];
          return next;
        });
      } else {
        await load();
      }

      setFormOpen(false);
      resetForm();
    } catch (err: any) {
      alert(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id: number) => {
    const token = localStorage.getItem('token');
    if (!token) { alert('Please log in'); return; }
    const ok = await confirm({
      title: "Delete hero item",
      message: "Are you sure you want to delete this hero item?",
      warning: "This action cannot be undone.",
      confirmLabel: "Delete hero",
      variant: "danger",
    });
    if (!ok) return;
    try {
      const res = await fetch(`${API}/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || 'Delete failed');
      setItems(prev => prev.filter(item => item.id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete');
    }
  };

  const editingImages = editing
    ? normalizeImages(Array.isArray(editing.images) ? editing.images : safeParseArray(editing.images) || [])
    : [];

  return (
    <>
    <div className="p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl sm:text-2xl font-bold">Hero Sections</h1>
        <GuzeAddButton onClick={openCreate} label="Add new hero section" />
      </div>

      {loading && <div>Loading...</div>}
      {error && <div className="text-red-600">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {parsedItems.map(item => (
          <div key={`${item.id}-${item.updated_at || ''}`} className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{item.title}</h2>
              <div className="flex gap-2">
                <button type="button" onClick={() => openEdit(item)} className="px-3 py-1 bg-yellow-500 text-white rounded">Edit</button>
                <button type="button" onClick={() => onDelete(item.id)} className="px-3 py-1 bg-red-600 text-white rounded">Delete</button>
              </div>
            </div>
            {item.image_title && <p className="text-sm text-gray-600">{item.image_title}</p>}
            {item.description && <p className="mt-2 text-gray-700 whitespace-pre-wrap">{item.description}</p>}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {normalizeImages(item.images).map((img, idx) => (
                <div key={`${img.file}-${idx}`} className="flex flex-col items-start">
                  <img
                    src={heroImageSrc(img.file, item.updated_at || item.id)}
                    alt="hero"
                    className="w-full h-24 object-cover rounded bg-gray-100"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.visibility = 'hidden';
                    }}
                  />
                  {img.title ? <span className="text-xs text-gray-600 mt-1 line-clamp-2">{img.title}</span> : null}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {formOpen && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editing ? 'Edit Hero' : 'Create Hero'}</h3>
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium">Title</label>
                <input value={title} onChange={e => setTitle(e.target.value)} className="mt-1 w-full border rounded px-3 py-2" required disabled={saving} />
              </div>
              <div>
                <label className="block text-sm font-medium">Description</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} className="mt-1 w-full border rounded px-3 py-2 min-h-[100px]" disabled={saving} />
              </div>
              <div>
                <label className="block text-sm font-medium">Image Title</label>
                <input value={imageTitle} onChange={e => setImageTitle(e.target.value)} className="mt-1 w-full border rounded px-3 py-2" disabled={saving} />
              </div>

              {editing && editingImages.length > 0 && (
                <div>
                  <label className="block text-sm font-medium mb-2">Current images</label>
                  <div className="grid grid-cols-3 gap-2">
                    {editingImages.map((img, idx) => (
                      <img
                        key={`${img.file}-${idx}`}
                        src={heroImageSrc(img.file, editing.updated_at || editing.id)}
                        alt={`Current ${idx + 1}`}
                        className="w-full h-20 object-cover rounded border bg-gray-100"
                      />
                    ))}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">New uploads below are added; existing images are kept.</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium">Hero Images (up to 5)</label>
                <div className="mt-2 space-y-2">
                  {[0, 1, 2, 3, 4].map(idx => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        ref={fileInputRefs[idx]}
                        type="file"
                        accept="image/*"
                        onChange={e => onSelectFileAt(idx, e)}
                        className="mt-1"
                        disabled={saving}
                      />
                      {previewUrls[idx] && (
                        <img src={previewUrls[idx]!} alt={`Preview ${idx + 1}`} className="w-12 h-12 object-cover rounded border" />
                      )}
                      <input
                        value={fileTitles[idx] || ''}
                        onChange={e => onChangeFileTitle(idx, e.target.value)}
                        placeholder={`Title for image ${idx + 1}`}
                        className="flex-1 border rounded px-2 py-1 text-sm"
                        disabled={saving}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setFormOpen(false); resetForm(); }}
                  className="px-4 py-2 border rounded"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-60"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
    {confirmDialog}
    </>
  );
}

function safeParseArray(v: any): any[] | null {
  try { const p = JSON.parse(v); return Array.isArray(p) ? p : null; } catch { return null; }
}

function normalizeImages(v: any): { file: string; title?: string }[] {
  const arr = Array.isArray(v) ? v : (safeParseArray(v) || []);
  return arr.map((it: any) => {
    if (typeof it === 'string') return { file: it };
    if (it && typeof it === 'object') return { file: it.file || it.filename || '', title: it.title };
    return { file: '' };
  }).filter(x => !!x.file);
}
