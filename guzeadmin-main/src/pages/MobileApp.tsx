import { useEffect, useState } from 'react';
import { HiOutlineDevicePhoneMobile } from 'react-icons/hi2';
import { FaApple, FaGooglePlay } from 'react-icons/fa';
import CompanySettingsService from '../services/companySettingsService';

function normalizeUrl(value: string) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const MobileApp = () => {
  const [appStoreUrl, setAppStoreUrl] = useState('');
  const [playStoreUrl, setPlayStoreUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await CompanySettingsService.getCompanyProfile();
        const branding = data?.data?.settings?.branding || data?.settings?.branding || {};
        setAppStoreUrl(branding.app_store_url?.value || '');
        setPlayStoreUrl(branding.play_store_url?.value || '');
      } catch (e: any) {
        setError(e?.message || 'Failed to load mobile app links');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setMessage('');
      setError('');
      await CompanySettingsService.updateCompanySettings({
        app_store_url: normalizeUrl(appStoreUrl),
        play_store_url: normalizeUrl(playStoreUrl),
      });
      setAppStoreUrl(normalizeUrl(appStoreUrl));
      setPlayStoreUrl(normalizeUrl(playStoreUrl));
      setMessage('Mobile app links saved. They will show in the website footer when set.');
    } catch (e: any) {
      setError(e?.message || 'Failed to save links');
    } finally {
      setSaving(false);
    }
  };

  const clearLink = (which: 'apple' | 'play') => {
    if (which === 'apple') setAppStoreUrl('');
    else setPlayStoreUrl('');
  };

  return (
    <div className="guze-page w-full min-w-0 space-y-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2c2c6c] text-white">
          <HiOutlineDevicePhoneMobile className="text-xl" />
        </div>
        <div>
          <h3 className="guze-table-title mb-0">Mobile App Links</h3>
          <p className="mt-1 text-sm text-gray-500">
            Add App Store and Google Play URLs. The website footer shows “Get the app” badges only when a link is filled in.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : (
        <form onSubmit={handleSave} className="max-w-2xl space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div>
            <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-700">
              <FaApple className="text-lg" />
              Apple App Store URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={appStoreUrl}
                onChange={(e) => setAppStoreUrl(e.target.value)}
                placeholder="https://apps.apple.com/app/idXXXXXXXX"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#2c2c6c] focus:outline-none focus:ring-2 focus:ring-[#2c2c6c]/20"
              />
              {appStoreUrl && (
                <button
                  type="button"
                  onClick={() => clearLink('apple')}
                  className="shrink-0 rounded-lg border border-gray-200 px-3 text-sm text-gray-600 hover:bg-gray-50"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-700">
              <FaGooglePlay className="text-lg text-[#34A853]" />
              Google Play Store URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={playStoreUrl}
                onChange={(e) => setPlayStoreUrl(e.target.value)}
                placeholder="https://play.google.com/store/apps/details?id=com.example.app"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#2c2c6c] focus:outline-none focus:ring-2 focus:ring-[#2c2c6c]/20"
              />
              {playStoreUrl && (
                <button
                  type="button"
                  onClick={() => clearLink('play')}
                  className="shrink-0 rounded-lg border border-gray-200 px-3 text-sm text-gray-600 hover:bg-gray-50"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {(appStoreUrl || playStoreUrl) && (
            <div className="rounded-lg border border-[#FFA500]/30 bg-[#FEF7DD] p-3 text-xs text-[#2c2c6c]">
              Preview: footer will show
              {appStoreUrl ? ' App Store' : ''}
              {appStoreUrl && playStoreUrl ? ' +' : ''}
              {playStoreUrl ? ' Google Play' : ''}
              {' '}badge{appStoreUrl && playStoreUrl ? 's' : ''}.
            </div>
          )}

          {message && <p className="text-sm text-green-700">{message}</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#2c2c6c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#333B8A] disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save links'}
          </button>
        </form>
      )}
    </div>
  );
};

export default MobileApp;
