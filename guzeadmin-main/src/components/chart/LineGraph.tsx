import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { useAppSelector } from "../../hooks";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const LineGraph = () => {
  const { darkMode } = useAppSelector((state) => state.darkMode);
  if (darkMode) {
    ChartJS.defaults.color = "#F5E6E0";
    ChartJS.defaults.backgroundColor = "#F5E6E0";
    ChartJS.defaults.borderColor = "#F5E6E0";
  } else {
    ChartJS.defaults.color = "#2c2c6c";
    ChartJS.defaults.backgroundColor = "#2c2c6c";
    ChartJS.defaults.borderColor = "#2c2c6c";
  }

  const options = {};
  const data = {
    labels: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    datasets: [
      {
        label: "Traffic",
        data: [10000, 30000, 15000, 30000, 25000, 19000, 50000],
      },
    ],
  };

  return <Line data={data} options={options} />;
};
export default LineGraph;
