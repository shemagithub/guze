// *********************
// Role of the component: SingleStats component that displays the single stats with the title and value
// Name of the component: SingleStats.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 1.0
// Component call: <SingleStats title="New Orders" value="56" />
// Input parameters: roles: { title: string; value: string }
// Output: SingleStats component that displays the single stats with the title and value
// *********************

import { HiChartBar } from "react-icons/hi2";

const SingleStats = ({ title, value }: { title: string; value: string }) => {
  return (
    <div className="bg-secondary flex w-[300px] h-28 shadow-custom-white border-1 border-white flex items-center justify-between px-4 hover:scale-105 hover:ease-linear hover:duration-200 cursor-pointer">
      <div>
        <h3 className="text-primary text-xl font-bold">{title}</h3>
        <p className="text-primary text-2xl font-bold">{value}</p>
      </div>
      <HiChartBar className="w-16 text-primary/30" aria-hidden />
    </div>
  );
};
export default SingleStats;
