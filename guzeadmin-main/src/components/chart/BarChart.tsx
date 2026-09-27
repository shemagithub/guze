import { API_BASE_URL } from "../../config/api";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { useAppSelector } from "../../hooks";
import { useEffect, useMemo, useState } from "react";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const BarChart = () => {
  const { darkMode } = useAppSelector((state) => state.darkMode);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dailyCounts, setDailyCounts] = useState<number[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  if (darkMode) {
    ChartJS.defaults.color = "#F5E6E0";
    ChartJS.defaults.backgroundColor = "#F5E6E0";
    ChartJS.defaults.borderColor = "#F5E6E0";
  } else {
    ChartJS.defaults.color = "#2c2c6c";
    ChartJS.defaults.backgroundColor = "#2c2c6c";
    ChartJS.defaults.borderColor = "#2c2c6c";
  }

  useEffect(() => {
    const fetchDailyOrders = async () => {
      try {
        setLoading(true);
        setError(null);
        // Try a likely backend endpoint for orders daily stats
        const res = await fetch(`${API_BASE_URL}/orders/stats/daily`);
        if (!res.ok) throw new Error("Failed to fetch daily order stats");
        const json = await res.json();
        // Expecting shape: { success: true, data: [{ label: 'Monday', count: 120 }, ...] }
        const points = json?.data || [];
        const fetchedLabels = points.map((p: any) => p.label ?? p.day ?? "");
        const counts = points.map((p: any) => Number(p.count ?? p.value ?? 0));
        if (fetchedLabels.length && counts.length) {
          setLabels(fetchedLabels);
          setDailyCounts(counts);
          return;
        }
        // Fallback to last 7 days if structure is different
        throw new Error("Unexpected data shape for daily order stats");
      } catch (e: any) {
        setError(e?.message || "Unable to load stats");
        // Graceful fallback to static demo data
        setLabels(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
        setDailyCounts([120, 300, 150, 180, 100, 200, 300]);
      } finally {
        setLoading(false);
      }
    };
    fetchDailyOrders();
  }, []);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true, labels: { boxWidth: 12 } },
      title: { display: false },
      tooltip: { mode: "index" as const, intersect: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" },
        ticks: { precision: 0 },
      },
      x: {
        grid: { display: false },
      },
    },
  }), [darkMode]);

  const data = useMemo(() => ({
    labels: labels.length ? labels : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    datasets: [
      {
        label: "Orders",
        data: dailyCounts.length ? dailyCounts : [120, 300, 150, 180, 100, 200, 300],
        backgroundColor: darkMode ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.8)",
        borderColor: darkMode ? "rgba(255,255,255,1)" : "rgba(0,0,0,1)",
        borderWidth: 1,
        borderRadius: 4,
        barPercentage: 0.6,
        categoryPercentage: 0.6,
      },
    ],
  }), [labels, dailyCounts, darkMode]);

  if (loading) {
    return (
      <div style={{ minHeight: 220 }} className="flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: 220 }} className="relative">
      {error && (
        <div className="absolute top-2 right-2 text-xs text-red-500 bg-white/70 dark:bg-black/50 px-2 py-1 rounded">
          Using fallback data
        </div>
      )}
      <Bar options={options} data={data} />
    </div>
  );
};
export default BarChart;
