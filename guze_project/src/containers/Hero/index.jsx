import { useState, useRef, useEffect, useCallback } from "react";
import { FaArrowRight, FaArrowLeft } from "react-icons/fa";
import Image1 from "~assets/img/img-gitanu-png.png";
import Image2 from "~assets/img/GuzeQuill.png";
import Image3 from "~assets/img/GuzeMall.png";
import Image4 from "~assets/img/painter.png";
import Image5 from "~assets/img/dancer.png";
import { Link, useNavigate } from "react-router-dom";
import BlueSmokeLoader from "~components/BlueSmokeLoader";
import HeroReviews from "~components/HeroReviews";
import OptimizedImage from "~components/OptimizedImage";
import { useImageFrameControls } from "~hooks/useImageFrameControls";
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const HeroSection = () => {
  const fallbackSlides = [
    { 
      id: 1,
      title: "GuzeKustomz",
      brandName: { first: "Guze", second: "Kustomz" },
      textColor: { first: "#2c2c6c", second: "#FFA500" },
      image: Image1 
    },
    { 
      id: 2,
      title: "GuzeQuill",
      brandName: { first: "Guze", second: "Quill" },
      textColor: { first: "#2c2c6c", second: "#FFA500" },
      image: Image2 
    },
    { 
      id: 3,
      title: "GuzeMall",
      brandName: { first: "Guze", second: "Mall" },
      textColor: { first: "#2c2c6c", second: "#FFA500" },
      image: Image3 
    },
    { 
      id: 4,
      title: "PaintGuze",
      brandName: { first: "Paint", second: "Guze" },
      textColor: { first: "#2c2c6c", second: "#FFA500" },
      image: Image4 
    },
    { 
      id: 5,
      title: "GuzeDance",
      brandName: { first: "Guze", second: "Dance" },
      textColor: { first: "#2c2c6c", second: "#FFA500" },
      image: Image5 
    }
  ];

  const [slides, setSlides] = useState(fallbackSlides);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [current, setCurrent] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const carouselRef = useRef(null);
  const navigate = useNavigate();
  const pauseTimeoutRef = useRef(null);
  const preloadedImagesRef = useRef(new Set());

  // Minimum swipe distance (in px) - adjustable for mobile
  const [minSwipeDistance, setMinSwipeDistance] = useState(50);

  // Load slides from backend hero API with graceful fallback
  useEffect(() => {
    let cancelled = false;
    async function loadHero() {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(`${API_BASE_URL}/hero`);
        const json = await res.json();
        if (!res.ok || !json?.success) throw new Error(json?.message || 'Failed to load hero');
        const rows = Array.isArray(json.data) ? json.data : [];
        if (!rows.length) return; // keep fallback
        const mapped = rows.map((row, idx) => {
          const imgs = safeParseArray(row.images) || [];
          const firstImg = imgs[0] ? `${HERO_IMAGE_BASE}${imgs[0]}` : Image1;
          const [first, second] = splitTitle(row.title);
          return {
            id: row.id || idx + 1,
            title: row.title || 'Hero',
            brandName: { first, second },
            textColor: { first: "#2c2c6c", second: "#FFA500" },
            image: firstImg
          };
        });
        if (!cancelled) setSlides(mapped);
      } catch (e) {
        if (!cancelled) setError(String(e?.message || e || 'Failed'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadHero();
    return () => { cancelled = true; };
  }, []);

  // Shuffle slides on small screens (only once) to give a 'shuffling' effect on phones
  const mobileShuffledRef = useRef(false);
  function shuffleArray(arr) {
    const a = Array.isArray(arr) ? [...arr] : [];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  useEffect(() => {
    // set mobile swipe sensitivity when component mounts and on resize
    const updateForViewport = () => {
      try {
        const w = window.innerWidth || 0;
        if (w <= 640) {
          setMinSwipeDistance(30); // easier to swipe on phones
        } else {
          setMinSwipeDistance(50);
        }
      } catch (e) {
        setMinSwipeDistance(50);
      }
    };

    updateForViewport();
    window.addEventListener('resize', updateForViewport);
    return () => window.removeEventListener('resize', updateForViewport);
  }, []);

  useEffect(() => {
    try {
      const w = window.innerWidth || 0;
      if (w <= 640 && !mobileShuffledRef.current && slides && slides.length > 1) {
        setSlides(prev => shuffleArray(prev));
        mobileShuffledRef.current = true;
      }
    } catch (e) {
      // ignore
    }
  }, [slides]);

  const handleNext = useCallback(() => {
    setIsPaused(true);
    setCurrent(prev => (prev === slides.length - 1 ? 0 : prev + 1));
    // Resume auto-slide after 5 seconds of inactivity (clear previous timeout)
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => {
      setIsPaused(false);
      pauseTimeoutRef.current = null;
    }, 5000);
  }, [slides.length]);

  const handlePrev = useCallback(() => {
    setIsPaused(true);
    setCurrent(prev => (prev === 0 ? slides.length - 1 : prev - 1));
    if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
    pauseTimeoutRef.current = setTimeout(() => {
      setIsPaused(false);
      pauseTimeoutRef.current = null;
    }, 5000);
  }, [slides.length]);

  const { interactionClassName, interactionHandlers } = useImageFrameControls();

  // Touch handlers
  const handleTouchStart = (e) => {
    interactionHandlers.onTouchStart?.(e);
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.touches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (touchStart && touchEnd) {
      const distance = touchStart - touchEnd;
      const isLeftSwipe = distance > minSwipeDistance;
      const isRightSwipe = distance < -minSwipeDistance;

      if (isLeftSwipe) {
        handleNext();
      }
      if (isRightSwipe) {
        handlePrev();
      }
    }

    setTouchStart(0);
    setTouchEnd(0);
    interactionHandlers.onTouchEnd?.();
  };

  // Mouse drag handlers
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setStartX(e.pageX);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    const currentX = e.pageX;
    const diff = startX - currentX;

    if (Math.abs(diff) > minSwipeDistance) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrev();
      }
      setIsDragging(false);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Add and remove event listeners
  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    carousel.addEventListener('mousemove', handleMouseMove);
    carousel.addEventListener('mouseup', handleMouseUp);
    carousel.addEventListener('mouseleave', handleMouseUp);

    return () => {
      carousel.removeEventListener('mousemove', handleMouseMove);
      carousel.removeEventListener('mouseup', handleMouseUp);
      carousel.removeEventListener('mouseleave', handleMouseUp);
    };
  }, [isDragging, startX]);

  // Preload slide images to avoid jank when switching slides
  useEffect(() => {
    slides.forEach((s) => {
      const url = s?.image;
      if (!url || preloadedImagesRef.current.has(url)) return;
      const img = new Image();
      img.src = url;
      img.onload = () => preloadedImagesRef.current.add(url);
      img.onerror = () => preloadedImagesRef.current.add(url);
    });
  }, [slides]);

  // Auto-slide functionality
  useEffect(() => {
    if (!isPaused) {
      const timer = setInterval(() => {
        setCurrent(prev => (prev === slides.length - 1 ? 0 : prev + 1));
      }, 3000); // Change slide every 3 seconds

      return () => clearInterval(timer);
    }
  }, [isPaused, slides.length]);

  const handleSlideClick = (slideTitle) => {
    setIsPaused(true);
    
    // Navigate based on slide title
    if (slideTitle === "GuzeKustomz") {
      navigate('/store');
    } else {
      navigate('/soon');
    }
  };

  return (
    <section className="bg-[#FEF7DD] min-h-screen pt-20 sm:pt-24 md:pt-28 lg:pt-32 
      pb-8 sm:pb-12 md:pb-16 lg:pb-24 
      px-4 sm:px-6 md:px-8 lg:px-12 
      flex flex-col lg:flex-row items-center 
      justify-between max-w-[1440px] mx-auto gap-8 lg:gap-0">
      {/* Text Section */}
      <div className="w-full lg:w-1/2 text-center lg:text-left lg:pr-8 mt-2 sm:mt-4">
        <h1 className="text-[100px] sm:text-8xl md:text-8xl lg:text-[120px] font-bold text-[#333B8A] 
          leading-none mb-3 sm:mb-4 md:mb-6 lg:mb-8 font-['Montserrat']">
          Guze
        </h1>
        <p className="text-gray-700 text-sm sm:text-base md:text-lg leading-relaxed 
          mb-4 sm:mb-5 md:mb-6 lg:mb-8 max-w-[500px] mx-auto lg:mx-0">
          Welcome to GUZE, where creativity meets craftsmanship. We specialize in bringing
          your unique style to life through custom fashion, bespoke shoe designs, and vibrant
          graphic art. Whether you're an artist seeking premium supplies or someone with a
          passion for individuality, GUZE is your ultimate destination for creativity and self-expression.
          Let's redefine art, one masterpiece at a time.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 md:gap-6 justify-center lg:justify-start">
          <Link to="/artgallery" className="bg-[#333B8A] text-white px-4 sm:px-6 md:px-8 lg:px-10 py-2 sm:py-3 lg:py-4 
            rounded-full shadow-lg sm:shadow-xl text-sm sm:text-base md:text-lg font-bold hover:bg-[#3a3a8c] 
            transition-all duration-300 hover:scale-105 transform w-full sm:w-auto">
            ART GALLERY
          </Link>
          <Link to="/store" className="bg-[#FFA500] text-white px-4 sm:px-6 md:px-8 lg:px-10 py-2 sm:py-3 lg:py-4 
            rounded-full shadow-lg sm:shadow-xl text-sm sm:text-base md:text-lg font-bold 
            hover:bg-[#FFA500] hover:text-[#2c2c6c]
            transition-all duration-300 hover:scale-105 transform w-full sm:w-auto
            shadow-[2px_2px_6px_rgba(0,0,0,0.15)] sm:shadow-[4px_4px_10px_rgba(0,0,0,0.15)]
            hover:shadow-[4px_4px_10px_rgba(0,0,0,0.2)] sm:hover:shadow-[6px_6px_15px_rgba(0,0,0,0.2)]"
          >
            STORE
          </Link>
        </div>

        <HeroReviews />
      </div>

      {/* Carousel Section */}
      <div 
        ref={carouselRef}
        className={`relative w-full sm:w-[400px] md:w-[500px] lg:w-[600px] 
          h-[300px] sm:h-[400px] md:h-[500px] lg:h-[600px] 
          mt-12 sm:mt-8 lg:mt-0 cursor-grab active:cursor-grabbing ${interactionClassName}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onPointerDown={interactionHandlers.onPointerDown}
      >
       

        {/* Main Carousel */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#5D457F]/20 backdrop-blur-[1px]">
            <BlueSmokeLoader size={100} text="Loading hero..." textClassName="text-white" />
          </div>
        )}
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute top-0 left-0 w-full sm:w-[400px] md:w-[500px] h-[260px] sm:h-[400px] md:h-[500px] 
              transition-all duration-700 ease-out flex flex-col items-center justify-center 
              bg-white rounded-[25px] sm:rounded-[35px] md:rounded-[45px] p-4 sm:p-6 md:p-8 
              border-2 backdrop-blur-sm
              ${index === current 
                ? "opacity-100 scale-[0.85] border-black/20 z-30 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] cursor-pointer" 
                : "opacity-60 scale-[0.92] border-black/5 -rotate-6 z-10 shadow-[0_15px_45px_-10px_rgba(0,0,0,0.15)]"
              }
              ${isDragging ? "transition-none" : ""}
              hover:${index === current 
                ? "scale-[0.87] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.35)]" 
                : "scale-[0.93] rotate-[-4deg]"
              }
              transform-gpu will-change-transform`}
            style={{
              transformOrigin: 'center center',
              perspective: '1000px',
              backfaceVisibility: 'hidden'
            }}
            onClick={() => index === current && handleSlideClick(slide.title)}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
          >
            <div className={`w-full h-full relative ${
              slide.id === current 
                ? "animate-cardFloat group" 
                : "animate-cardHover"
            }`}>
              {/* Brand Title */}
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6 text-center">
                <span className="text-[#2c2c6c]">{slide.brandName.first}</span>
                <span className="text-[#ffb400]">{slide.brandName.second}</span>
              </h2>

              {/* Image Container */}
              <div className="flex-1 relative flex items-center justify-center">
                {/* Background Glow */}
                <div className="absolute inset-0 bg-gradient-to-b from-orange-50/50 to-transparent 
                  rounded-3xl opacity-80"></div>
                
                {/* Enhanced Shadow */}
                <div className="absolute bottom-2 w-[80%] h-6 bg-black/10 
                  blur-xl rounded-full transform scale-x-[0.9]"></div>
                {/* Product Image */}
                <OptimizedImage
                  src={slide.image}
                  alt={slide.title}
                  priority={slide.id === current}
                  className={`w-[70%] sm:w-[90%] h-[160px] sm:h-[220px] md:h-[320px] 
                    object-contain object-center
                    transform -rotate-[12deg] hover:-rotate-[8deg] 
                    transition-all duration-500 ease-out 
                    hover:scale-105 relative z-20
                    mx-auto my-4
                    ${slide.id === current ? 'group-hover:scale-110' : ''}`}
                  style={{ 
                    filter: `
                      drop-shadow(0 20px 20px rgba(0,0,0,0.12))
                      drop-shadow(0 10px 10px rgba(0,0,0,0.08))
                    `,
                    transformOrigin: 'center center',
                    imageRendering: 'crisp-edges',
                    maxWidth: '100%',
                    aspectRatio: '1/1'
                  }}
                />

                {/* Click Indicator - Only show for current slide */}
                {slide.id === current && (
                  <div className="absolute inset-0 flex items-center justify-center
                    bg-black/0 group-hover:bg-black/5 
                    transition-all duration-300 rounded-3xl">
                    <span className="opacity-0 group-hover:opacity-100 
                      transform translate-y-4 group-hover:translate-y-0
                      transition-all duration-300 
                      text-gray-800 font-medium text-sm sm:text-base
                      bg-white/80 px-4 py-2 rounded-full">
                      Click to view
                    </span>
                  </div>
                )}
              </div>
              
            </div>
            
          </div>
          
        ))}

        {/* Visual swipe indicator - shows on touch/drag */}
        <div 
          className={`absolute inset-0 pointer-events-none transition-opacity duration-300 
            ${isDragging || (touchStart && touchEnd) ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white/20 to-transparent"></div>
        
        </div>

        {/* Navigation Buttons - Hidden in large screens */}
        <button
          onClick={handlePrev}
          className="guze-frame-nav-btn absolute lg:hidden left-2 sm:left-4 border-black/20 border-2 
            top-1/2 transform -translate-y-1/2 
            w-8 sm:w-10 h-8 sm:h-10 bg-white rounded-full shadow-md
            flex items-center justify-center hover:shadow-lg 
            transition-all duration-300 z-40 hover:bg-gray-50
            active:scale-95"
        >
          <FaArrowLeft className="text-[#2c2c6c] text-sm sm:text-lg" />
        </button>

        <button
          onClick={handleNext}
          className="guze-frame-nav-btn absolute lg:hidden -right-2 sm:right-4 border-black/20 border-2 
            top-1/2 transform -translate-y-1/2
            w-8 sm:w-10 h-8 sm:h-10 bg-white rounded-full shadow-md 
            flex items-center justify-center hover:shadow-lg 
            transition-all duration-300 z-40 hover:bg-gray-50
            active:scale-95"
        >
          <FaArrowRight className="text-[#2c2c6c] text-sm sm:text-lg" />
        </button>

        {/* Store link button */}
    

        {/* Optional: Add progress indicator */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2 z-40">
          {slides.map((_, index) => (
            <div
              key={index}
              className={`h-1 rounded-full transition-all duration-300
                ${index === current 
                  ? 'w-6 bg-[#ffb400]' 
                  : 'w-2 bg-gray-300'
                }`}
            />
          ))}
        </div>

     
      </div>

      {/* Add this to your global CSS or style tag */}
     
    </section>
  );
};

export default HeroSection;

function safeParseArray(v) {
  try { const p = Array.isArray(v) ? v : JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; }
}

function splitTitle(title) {
  if (!title) return ["Guze", "Hero"];
  const parts = String(title).trim().split(/\s+/);
  if (parts.length === 1) return [parts[0], ""];
  return [parts[0], parts.slice(1).join(' ')];
}
