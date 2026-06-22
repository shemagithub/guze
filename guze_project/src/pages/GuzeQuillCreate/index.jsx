import { useNavigate } from 'react-router-dom';
import BookImage from "~assets/img/GuzeQuill.png";

const GuzeQuillCreatePage = () => {
  const navigate = useNavigate();

  const handleRead = (itemId) => {
    // Handle read action - can navigate to detail page or show content
    console.log('Read item:', itemId);
    // You can navigate to a detail page or show a modal
  };

  const handleCreateMine = () => {
    // Navigate to booking page with GuzeQuill service details
    navigate('/book', {
      state: {
        serviceDetails: {
          service: "GuzeQuill",
          mainService: "GuzeQuill",
          locations: ["Main Branch", "City Center", "East Wing"],
          services: ["Comic Book Session", "Writing Workshop", "Reading Class"],
          defaultDescription: "Book your educational session with GuzeQuill"
        }
      }
    });
  };

  // Sample story items - replace with actual data
  const storyItems = [
    {
      id: 1,
      title: "My First Story",
      description: "hchfndhdjdnchcncncnchchndncnchen chcbhchchnxjnxnxhxndhdudhdhdyd bbdbchhdjdnndndhdhdhdjdndhdhdh dhdhhdhdndbhdhdyfgfbfhfujdjndndh hffhhdbfhfhdjndnfhhfudjdndhdbcgfyf jfjf."
    },
    {
      id: 2,
      title: "Adventure Tale",
      description: "hchfndhdjdnchcncncnchchndncnchen chcbhchchnxjnxnxhxndhdudhdhdyd bbdbchhdjdnndndhdhdhdjdndhdhdh dhdhhdhdndbhdhdyfgfbfhfujdjndndh hffhhdbfhfhdjndnfhhfudjdndhdbcgfyf jfjf."
    },
    {
      id: 3,
      title: "Learning Journey",
      description: "hchfndhdjdnchcncncnchchndncnchen chcbhchchnxjnxnxhxndhdudhdhdyd bbdbchhdjdnndndhdhdhdjdndhdhdh dhdhhdhdndbhdhdyfgfbfhfujdjndndh hffhhdbfhfhdjndnfhhfudjdndhdbcgfyf jfjf."
    },
    {
      id: 4,
      title: "Creative Writing",
      description: "hchfndhdjdnchcncncnchchndncnchen chcbhchchnxjnxnxhxndhdudhdhdyd bbdbchhdjdnndndhdhdhdjdndhdhdh dhdhhdhdndbhdhdyfgfbfhfujdjndndh hffhhdbfhfhdjndnfhhfudjdndhdbcgfyf jfjf."
    }
  ];

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-20 sm:pt-24 md:pt-28 pb-6 sm:pb-8 md:pb-12 px-3 sm:px-4 md:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Top Section - Blue Circle and Gray Bars */}
        <div className="mb-6">
          {/* Large Blue Circle - Centered */}
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-[#333B8A] rounded-full shadow-lg"></div>
          </div>
          
          {/* Two Gray Bars */}
          <div className="flex gap-4 mb-8">
            <div className="h-12 bg-gray-300 dark:bg-gray-600 rounded-lg flex-1 max-w-[200px]"></div>
            <div className="h-12 bg-gray-300 dark:bg-gray-600 rounded-lg flex-1"></div>
          </div>
        </div>

        {/* Main Content Card - White card with rounded corners */}
        <div className="bg-white rounded-[30px] shadow-xl p-4 sm:p-6 md:p-8 lg:p-12 mb-8">
          {/* Title - STORY TITLE in handwritten style */}
          <div className="mb-6 lg:mb-8">
            <h1 
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-black"
              style={{ 
                fontFamily: '"Brush Script MT", "Lucida Handwriting", cursive, serif',
                textShadow: '2px 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              STORY TITLE
            </h1>
          </div>

          {/* Gallery Grid - 2x2 Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {storyItems.map((item) => (
              <div 
                key={item.id}
                className="bg-white rounded-[20px] shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-xl transition-all duration-300"
              >
                <div className="flex flex-col lg:flex-row h-full">
                  {/* Left Section - Image Placeholder with "Text" */}
                  <div className="w-full lg:w-1/2 bg-gray-200 dark:bg-gray-700 flex items-center justify-center min-h-[200px] lg:min-h-[250px] relative">
                    <span className="text-gray-600 dark:text-gray-400 font-bold text-lg sm:text-xl">
                      Text
                    </span>
                    {/* Optional: You can add an image here later */}
                    {/* <img 
                      src={BookImage} 
                      alt={item.title}
                      className="w-full h-full object-cover opacity-50"
                    /> */}
                  </div>

                  {/* Right Section - Text and Button */}
                  <div className="w-full lg:w-1/2 p-4 sm:p-6 flex flex-col justify-between">
                    <div>
                      {/* Text Heading */}
                      <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-3">
                        Text
                      </h2>
                      
                      {/* Description */}
                      <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {/* READ Button - Bottom Right */}
                    <div className="flex justify-end mt-4">
                      <button
                        onClick={() => handleRead(item.id)}
                        className="bg-[#ffb400] text-white px-5 py-2.5 sm:px-6 sm:py-3 rounded-full font-bold text-xs sm:text-sm hover:bg-[#ffc133] hover:text-[#333B8A] transform hover:scale-105 active:scale-95 transition-all duration-300 shadow-[2px_2px_6px_rgba(0,0,0,0.15)] hover:shadow-[4px_4px_10px_rgba(0,0,0,0.2)] uppercase tracking-wide"
                      >
                        READ
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Action Button - CREATE MINE */}
        <div className="flex justify-center">
          <button
            onClick={handleCreateMine}
            className="bg-[#ffb400] text-white px-8 py-4 sm:px-12 sm:py-5 md:px-16 md:py-6 rounded-full font-bold text-base sm:text-lg md:text-xl hover:bg-[#ffc133] hover:text-[#333B8A] transform hover:scale-105 active:scale-95 transition-all duration-300 shadow-[2px_2px_6px_rgba(0,0,0,0.15)] hover:shadow-[4px_4px_10px_rgba(0,0,0,0.2)] uppercase tracking-wide"
          >
            CREATE MINE
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuzeQuillCreatePage;

