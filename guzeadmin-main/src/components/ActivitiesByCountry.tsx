// *********************
// Role of the component: Component that displays single activities by country
// Name of the component: ActivitiesByCountry.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 1.0
// Component call: <ActivitiesByCountry />
// Input parameters: No input parameters
// Output: single activities by country
// *********************

import SingleActivity from "./SingleActivity";
import unitedStates from "../assets/united-states.png";
import unitedKingdom from "../assets/united-kingdom.png";
import china from "../assets/china.png";
import canada from "../assets/canada.png";
import germany from "../assets/germany.png";
import france from "../assets/france.png";

const ActivitiesByCountry = () => {
  return (
    <div>
      <h4 className="text-2xl text-white font-bold mb-7 max-[440px]:text-left">
        Activity by country
      </h4>
      <div className="w-full flex flex-col gap-y-4 max-[440px]:grid max-[440px]:grid-cols-2 max-[390px]:grid-cols-1">
        <SingleActivity
          mainTitle="United States"
          totalVisitors="5,200"
          totalMoney="$2300,20"
          percent="+20%"
        >
          <img src={unitedStates} alt="" />
        </SingleActivity>
        <SingleActivity
          mainTitle="United Kingdom"
          totalVisitors="3,100"
          totalMoney="$1000,00"
          percent="+15%"
        >
          <img src={unitedKingdom} alt="" />
        </SingleActivity>
        <SingleActivity
          mainTitle="China"
          totalVisitors="13,800"
          totalMoney="$8000,40"
          percent="+50%"
        >
          <img src={china} alt="" />
        </SingleActivity>
        <SingleActivity
          mainTitle="Canada"
          totalVisitors="3,700"
          totalMoney="$9000,34"
          percent="+45%"
        >
          <img src={canada} alt="" />
        </SingleActivity>
        <SingleActivity
          mainTitle="Germany"
          totalVisitors="8,100"
          totalMoney="$4000,00"
          percent="-5%"
        >
          <img src={germany} alt="" />
        </SingleActivity>
        <SingleActivity
          mainTitle="France"
          totalVisitors="900"
          totalMoney="$500,00"
          percent="-25%"
        >
          <img src={france} alt="" />
        </SingleActivity>
      </div>
    </div>
  );
};
export default ActivitiesByCountry;
