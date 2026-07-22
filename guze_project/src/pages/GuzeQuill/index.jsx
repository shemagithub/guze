import { useNavigate } from 'react-router-dom';
import BookImage from "~assets/img/GuzeQuill.png";
import Seo from '~components/SEO/Seo';

const GuzeQuillPage = () => {
  const navigate = useNavigate();

  const handleViewGallery = () => {
    // Navigate to GuzeQuill gallery page
    navigate('/guzequill-gallery');
  };

  const handleCreateMing = () => {
    // Navigate to GuzeQuill create page
    navigate('/guzequill-create');
  };

  return (
    <>
    <Seo
      title="GuzeQuill Books"
      description="GuzeQuill — educational comics and books that help children learn to read and write. Explore the gallery and creative stories from GUZE Kustomz."
      path="/guzequill"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'GuzeQuill' },
      ]}
    />
    <div className="bg-[#FEF7DD] min-h-screen pt-20 sm:pt-24 md:pt-28 pb-6 sm:pb-8 md:pb-12 px-3 sm:px-4 md:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Header Navigation Bars - Matching wireframe */}
        <div className="mb-6">
          <div className="flex gap-4 mb-6">
            <div className="h-12 bg-gray-300 dark:bg-gray-600 rounded-lg flex-1 max-w-[200px]"></div>
            <div className="h-12 bg-gray-300 dark:bg-gray-600 rounded-lg flex-1"></div>
          </div>
          
          {/* Brand Name with Icon - Handwritten style */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#333B8A] flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl sm:text-2xl">G</span>
            </div>
            <h1 
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold"
              style={{ 
                fontFamily: '"Brush Script MT", "Lucida Handwriting", cursive, serif',
                textShadow: '2px 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              <span className="text-[#333B8A]">Guze</span>
              <span className="text-[#ffb400]">Quill</span>
            </h1>
          </div>
        </div>

        {/* Main Content Card - White card with shadow */}
        <div className="bg-white rounded-[30px] shadow-xl p-4 sm:p-6 md:p-8 lg:p-12">
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
            {/* Left Section - Image/Media Area */}
            <div className="w-full lg:w-1/2">
              <div className="bg-gray-200 dark:bg-gray-700 rounded-[20px] h-[300px] sm:h-[400px] md:h-[500px] lg:h-[600px] flex items-center justify-center border-2 border-gray-300 dark:border-gray-600 shadow-inner overflow-hidden">
                <img 
                  src={BookImage} 
                  alt="GuzeQuill Educational Content" 
                  className="w-full h-full object-contain rounded-[20px] p-4"
                />
              </div>
            </div>

            {/* Right Section - Text and Buttons */}
            <div className="w-full lg:w-1/2 flex flex-col justify-center">
              {/* Text Section */}
              <div className="mb-6 lg:mb-8">
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4 lg:mb-6">
                  Text
                </h2>
                <p className="text-base sm:text-lg md:text-xl text-gray-700 dark:text-gray-300 leading-relaxed">
                  Teach your children to read and write easily! Dive into world of excellent people with GuzeQuill captivating comics and educational books. Our carefully crafted content helps young minds explore, learn, and grow through engaging stories and interactive learning experiences.
                </p>
              </div>

              {/* Action Buttons - Orange buttons matching wireframe */}
              <div className="flex flex-col sm:flex-row gap-4 mt-4 lg:mt-8">
                <button
                  onClick={handleViewGallery}
                  style={{ 
                    fontFamily: '"Brush Script MT", "Lucida Handwriting", cursive, serif',
                  }}
                  className="flex-1 bg-[#ffb400] text-white px-6 py-4 sm:px-8 sm:py-5 rounded-full font-bold text-base sm:text-lg hover:bg-[#ffc133] hover:text-[#333B8A] transform hover:scale-105 active:scale-95 transition-all duration-300 shadow-[2px_2px_6px_rgba(0,0,0,0.15)] hover:shadow-[4px_4px_10px_rgba(0,0,0,0.2)] uppercase tracking-wide"
                >
                  VIEW GALLERY
                </button>
                <button
                  onClick={handleCreateMing}
                  style={{ 
                    fontFamily: '"Brush Script MT", "Lucida Handwriting", cursive, serif',
                  }}
                  className="flex-1 bg-[#ffb400] text-white px-6 py-4 sm:px-8 sm:py-5 rounded-full font-bold text-base sm:text-lg hover:bg-[#ffc133] hover:text-[#333B8A] transform hover:scale-105 active:scale-95 transition-all duration-300 shadow-[2px_2px_6px_rgba(0,0,0,0.15)] hover:shadow-[4px_4px_10px_rgba(0,0,0,0.2)] uppercase tracking-wide"
                >
                  CREATE MINE
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default GuzeQuillPage;

