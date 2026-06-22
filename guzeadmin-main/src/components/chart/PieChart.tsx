import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, Tooltip, Legend, ArcElement } from "chart.js";
import { useAppSelector } from "../../hooks";

ChartJS.register(Tooltip, Legend, ArcElement);

const PieChart = () => {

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
    labels: ["Facebook", "Instagram", "Twitter", "YouTube", "LinkedIn"],
    datasets: [
      {
        label: "Time Spent",
        data: [120, 60, 30, 90, 45],
        backgroundColor: [
          "rgba(255,255,255, 1)",
          "rgba(255,255, 255, .8)",
          "rgba(255,255,255,.6)",
          "rgba(255,255,255,.4)",
          "rgba(255,255,255,.2)",
        ],
        hoverOffset: 4,
      },
    ],
  };

  return <Pie data={data} options={options} />;
};
export default PieChart;
