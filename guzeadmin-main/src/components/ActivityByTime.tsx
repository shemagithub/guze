// *********************
// Role of the component: Component that displays single activities by time
// Name of the component: ActivitiesByTime.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 1.0
// Component call: <ActivityByTime />
// Input parameters: No input parameters
// Output: single activities by time
// *********************

import { API_BASE_URL } from "../config/api";
import SingleActivity from "./SingleActivity";
import { FaClock } from "react-icons/fa6";
import { FaCalendarDay } from "react-icons/fa6";
import { FaCalendarDays } from "react-icons/fa6";
import { FaCalendarWeek } from "react-icons/fa6";
import { FaCalendar } from "react-icons/fa6";
import { FaAsterisk } from "react-icons/fa6";
import { useEffect, useState } from "react";

const ActivityByTime = () => {
  const [daily, setDaily] = useState<number>(1200);
  const [hourly, setHourly] = useState<number>(200);
  const [weekly, setWeekly] = useState<number>(8400);
  const [monthly, setMonthly] = useState<number>(32000);
  const [yearly, setYearly] = useState<number>(384000);
  const [lifetime] = useState<number>(2384000);

  useEffect(() => {
    const fetchDaily = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/orders/stats/daily`);
        if (!res.ok) return;
        const json = await res.json();
        const points = Array.isArray(json?.data) ? json.data : [];
        const sum = points.reduce((a: number, p: any) => a + Number(p.count || 0), 0);
        setWeekly(sum);
        setDaily(Math.round(sum / 7));
        setMonthly(Math.round(sum * 4));
        setYearly(Math.round(sum * 52));
        setHourly(Math.max(50, Math.round((sum / 7) / 8))); // rough hourly from daily/8h
      } catch (_) {
        // keep defaults
      }
    };
    fetchDaily();
  }, []);

  return (
    <div>
      <h4 className="text-2xl dark:text-secondary text-primary font-bold mb-7  max-[440px]:text-left">
        Activity by Time
      </h4>
      <div className="w-full flex flex-col gap-y-4 max-[440px]:grid max-[440px]:grid-cols-2 max-[390px]:grid-cols-1">
        <SingleActivity
          mainTitle="Hour"
          totalVisitors={hourly.toLocaleString()}
          totalMoney="$50,00"
          percent="+5%"
        >
          <FaClock className="dark:text-secondary text-white text-3xl" />
        </SingleActivity>
        <SingleActivity
          mainTitle="Daily"
          totalVisitors={daily.toLocaleString()}
          totalMoney="$300,00"
          percent="+5%"
        >
          <FaCalendarDay className="dark:text-secondary text-white text-3xl" />
        </SingleActivity>
        <SingleActivity
          mainTitle="Weekly"
          totalVisitors={weekly.toLocaleString()}
          totalMoney="$2100,50"
          percent="+10%"
        >
          <FaCalendarWeek className="dark:text-secondary text-white text-3xl" />
        </SingleActivity>
        <SingleActivity
          mainTitle="Monthly"
          totalVisitors={monthly.toLocaleString()}
          totalMoney="$8400,75"
          percent="+15%"
        >
          <FaCalendarDays className="dark:text-secondary text-white text-3xl" />
        </SingleActivity>
        <SingleActivity
          mainTitle="Yearly"
          totalVisitors={yearly.toLocaleString()}
          totalMoney="$100,200"
          percent="+20%"
        >
          <FaCalendar className="dark:text-secondary text-white text-3xl" />
        </SingleActivity>
        <SingleActivity
          mainTitle="Lifetime"
          totalVisitors={lifetime.toLocaleString()}
          totalMoney="$840,200"
          percent="+44%"
        >
          <FaAsterisk className="dark:text-secondary text-white text-3xl" />
        </SingleActivity>
      </div>
    </div>
  );
};
export default ActivityByTime;
