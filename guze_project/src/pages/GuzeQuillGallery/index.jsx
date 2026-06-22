import { useNavigate } from 'react-router-dom';
import BookImage from "~assets/img/GuzeQuill.png";

const GuzeQuillGalleryPage = () => {
  const navigate = useNavigate();

  const handleRead = (itemId) => {
    // Handle read action - can navigate to detail page or show content
    console.log('Read item:', itemId);
    // You can navigate to a detail page or show a modal
  };

  // Sample gallery items - replace with actual data
  const galleryItems = [
    {
      id: 1,
      title: "Educational Story 1",
      description: "Discover the world of learning through our engaging educational stories. Each story is carefully crafted to help children develop reading skills while having fun.",
      image: BookImage
    },
    {
      id: 2,
      title: "Comic Adventure 1",
      description: "Join our characters on exciting adventures that teach valuable lessons. These comics combine entertainment with education in a unique way.",
      image: BookImage
    },
    {
      id: 3,
      title: "Writing Workshop",
      description: "Learn the art of creative writing through our interactive workshops. Perfect for young minds eager to express themselves through words.",
      image: BookImage
    },
    {
      id: 4,
      title: "Reading Class",
      description: "Improve reading comprehension and vocabulary with our structured reading classes. Designed to make learning enjoyable and effective.",
      image: BookImage
    }
  ];

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-20 sm:pt-24 md:pt-28 pb-6 sm:pb-8 md:pb-12 px-3 sm:px-4 md:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Top Section - Blue Circle and Gray Bars */}
        <div className="mb-6">
          {/* Blue Circle */}
          <div className="flex justify-center mb-4">
            <div className="w-4 h-4 bg-[#333B8A] rounded-full"></div>
          </div>
          
          {/* Two Gray Bars */}
          <div className="flex gap-4 mb-6">
            <div className="h-12 bg-gray-300 dark:bg-gray-600 rounded-lg flex-1 max-w-[200px]"></div>
            <div className="h-12 bg-gray-300 dark:bg-gray-600 rounded-lg flex-1"></div>
          </div>
          
          {/* Title - GuzeQuill gallery in handwritten style */}
          <div className="mb-8">
            <h1 
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-black"
              style={{ 
                fontFamily: '"Brush Script MT", "Lucida Handwriting", cursive, serif',
                textShadow: '2px 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              <span className="text-[#333B8A]">Guze</span>
              <span className="text-[#ffb400]">Quill</span>
              <span className="text-black"> gallery</span>
            </h1>
          </div>
        </div>

        {/* Gallery Grid - 2x2 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {galleryItems.map((item) => (
            <div 
              key={item.id}
              className="bg-white rounded-[20px] shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-300"
            >
              <div className="flex flex-col lg:flex-row h-full">
                {/* Left Section - Image Placeholder */}
                <div className="w-full lg:w-1/2 bg-gray-200 dark:bg-gray-700 flex items-center justify-center min-h-[250px] lg:min-h-[300px]">
                  <img 
                    src={item.image} 
                    alt={item.title}
                    className="w-full h-full object-contain p-4"
                  />
                </div>

                {/* Right Section - Text and Button */}
                <div className="w-full lg:w-1/2 p-4 sm:p-6 flex flex-col justify-between">
                  <div>
                    {/* Text Heading */}
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4">
                      Text
                    </h2>
                    
                    {/* Description */}
                    <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                      {item.description}
                    </p>
                  </div>

                  {/* READ Button - Bottom Right */}
                  <div className="flex justify-end mt-auto">
                    <button
                      onClick={() => handleRead(item.id)}
                      className="bg-[#ffb400] text-white px-6 py-3 sm:px-8 sm:py-4 rounded-full font-bold text-sm sm:text-base hover:bg-[#ffc133] hover:text-[#333B8A] transform hover:scale-105 active:scale-95 transition-all duration-300 shadow-[2px_2px_6px_rgba(0,0,0,0.15)] hover:shadow-[4px_4px_10px_rgba(0,0,0,0.2)] uppercase tracking-wide"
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
    </div>
  );
};

export default GuzeQuillGalleryPage;

