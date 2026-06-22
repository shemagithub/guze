import { Link } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';

const NoPage = () => {
  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-20 sm:pt-24 md:pt-28 px-4 sm:px-6 md:px-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Back Button */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-[#2c2c6c] hover:text-[#3a3a8c] transition-colors mb-8"
        >
          <FaArrowLeft className="text-xl sm:text-2xl" />
          <span className="text-lg sm:text-xl">Back to Home</span>
        </Link>

        {/* 404 Content */}
        <div className="text-center mt-12 sm:mt-16 md:mt-20">
          <h1 className="text-[#2c2c6c] text-7xl sm:text-8xl md:text-9xl font-bold mb-6">
            404
          </h1>
          <h2 className="text-[#ffb400] text-2xl sm:text-3xl md:text-4xl font-bold mb-8">
            Page Not Found
          </h2>
          <p className="text-gray-700 text-lg sm:text-xl mb-12 max-w-2xl mx-auto">
            Oops! The page you're looking for doesn't exist. Let's get you back on track.
          </p>
          <Link 
            to="/"
            className="inline-block bg-[#ffb400] text-white px-8 sm:px-12 py-3 sm:py-4 rounded-full 
              text-lg sm:text-xl font-bold hover:bg-[#ffc133] hover:text-[#2c2c6c]
              transform hover:scale-105 transition-all duration-300 
              shadow-[4px_4px_10px_rgba(0,0,0,0.15)] 
              hover:shadow-[6px_6px_15px_rgba(0,0,0,0.2)]"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NoPage;
