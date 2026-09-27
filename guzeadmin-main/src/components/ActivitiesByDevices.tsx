// *********************
// Role of the component: Component that displays single activity by devices
// Name of the component: ActivitiesByDevices.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 1.0
// Component call: <Activities />
// Input parameters: No input parameters
// Output: single activities by country
// *********************

import { API_BASE_URL } from "../config/api";
import { FaApple } from "react-icons/fa6"
import SingleActivity from "./SingleActivity"
import { FaWindows } from "react-icons/fa6";
import { FaAndroid } from "react-icons/fa6";
import { FaLinux } from "react-icons/fa6";
import { FaQuestion } from "react-icons/fa6";
import { useEffect, useState } from "react";
import { formatFrw } from "../utils/currency";



type DeviceStat = { key: string; label: string; visitors: number; revenue: number; percent: string };

const Activities = () => {
  const [stats, setStats] = useState<DeviceStat[]>([
    { key: 'apple', label: 'Apple devices', visitors: 5200, revenue: 2300.20, percent: '+20%' },
    { key: 'windows', label: 'Windows devices', visitors: 2200, revenue: 1100.30, percent: '+5%' },
    { key: 'android', label: 'Android devices', visitors: 7200, revenue: 7100.99, percent: '+105%' },
    { key: 'linux', label: 'Linux devices', visitors: 103, revenue: 140, percent: '-3%' },
    { key: 'mac', label: 'Mac devices', visitors: 1700, revenue: 10500, percent: '+350%' },
    { key: 'other', label: 'Other', visitors: 1200, revenue: 1000, percent: '+22%' },
  ]);
  const [, setLoading] = useState(false);

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        setLoading(true);
        // Optional backend endpoint; falls back if not available
        const res = await fetch(`${API_BASE_URL}/dashboard/devices`);
        if (!res.ok) return; // keep fallback
        const json = await res.json();
        const data = json?.data as Array<any> | undefined;
        if (!Array.isArray(data)) return;
        const mapped: DeviceStat[] = data.map(d => ({
          key: String(d.key || d.label || '').toLowerCase(),
          label: String(d.label || d.key || 'Device'),
          visitors: Number(d.visitors || d.count || 0),
          revenue: Number(d.revenue || 0),
          percent: typeof d.delta === 'number' ? `${d.delta >= 0 ? '+' : ''}${d.delta}%` : String(d.percent || '+0%'),
        }));
        if (mapped.length) setStats(mapped);
      } catch (_) {
        // silent fallback
      } finally {
        setLoading(false);
      }
    };
    fetchDevices();
  }, []);

  return (
    <div className="activity-main">
          <h4 className="text-2xl dark:text-secondary text-primary font-bold mb-7 max-[440px]:text-left">Activity by devices</h4>
          <div className="w-full flex flex-col gap-y-4 max-[440px]:grid max-[440px]:grid-cols-2 max-[390px]:grid-cols-1">
            {stats.map(s => (
              <SingleActivity
                key={s.key}
                mainTitle={s.label}
                totalVisitors={s.visitors.toLocaleString()}
                totalMoney={formatFrw(s.revenue)}
                percent={s.percent}
              >
                {s.key.includes('apple') || s.key.includes('mac') ? (
                  <FaApple className="dark:text-secondary text-white text-3xl" />
                ) : s.key.includes('windows') ? (
                  <FaWindows className="dark:text-secondary text-white text-3xl" />
                ) : s.key.includes('android') ? (
                  <FaAndroid className="dark:text-secondary text-white text-3xl" />
                ) : s.key.includes('linux') ? (
                  <FaLinux className="dark:text-secondary text-white text-3xl" />
                ) : (
                  <FaQuestion className="dark:text-secondary text-white text-3xl" />
                )}
              </SingleActivity>
            ))}
          </div>
        </div>
  )
}
export default Activities