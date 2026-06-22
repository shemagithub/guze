import { Link } from "react-router-dom";
import { HiPlusSmall, HiEye } from "react-icons/hi2";

const Search = () => {

  return (
    <div>
      <div className="relative hidden md:flex items-center">
            <input
              type="text"
              placeholder="Search"
              className="w-[200px] lg:w-[300px] h-10 pl-5 pr-12 text-gray-600 
                bg-[#ece2c6] rounded-full 
                shadow-[inset_0_6px_6px_rgba(0,0,0,0.1),_0_1px_2px_rgba(0,0,0,0.05)]
                focus:outline-none focus:ring-2 focus:ring-[#2c2c6c]/20 
                transition-all duration-200"
            />
            <button 
              className="absolute right-1 w-8 h-8 flex items-center justify-center bg-[#2c2c6c] 
                text-white rounded-full hover:bg-[#000000] focus:outline-none 
                focus:ring-2 focus:ring-[#2c2c6c]/50 transition-all duration-200"
              aria-label="Search"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
    </div>
  );
};
export default Search;
