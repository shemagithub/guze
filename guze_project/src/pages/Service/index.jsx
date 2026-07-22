import { Link, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { useState, useEffect } from 'react';
import Seo from '~components/SEO/Seo';

// Import your images
import BookImage from "~assets/img/GuzeQuill.png";
import ShoesImage from "~assets/img/gitanu.png";
import ArtSuppliesImage from "~assets/img/GuzeMall.png";
import PaintingImage from "~assets/img/painter.png";
import DanceImage from "~assets/img/dancer.png";

const services = [
  {
    id: 1,
    title: {
      prefix: "Guze",
      suffix: "Kustomz"
    },
    description: "Your footwear, your canvas. GUZE elevates your shoe game with custom designs that turn every step into a masterpiece. Click to unleash your unique style.",
    image: ShoesImage,
    buttonText: "SHOP NOW",
    redirectTo: "/store"
  },
  {
    id: 2,
    title: {
      prefix: "Guze",
      suffix: "Quill"
    },
    description: "Teach your children to read and write easily! Dive into world of excellent people with GuzeQuill captivating comics and educational books.",
    image: BookImage,
    buttonText: "EXPLORE MORE",
    redirectTo: "/soon",
    bookingDetails: {
      service: "GuzeQuill",
      locations: ["Main Branch", "City Center", "East Wing"],
      services: ["Comic Book Session", "Writing Workshop", "Reading Class"],
      defaultDescription: "Book your educational session with GuzeQuill"
    }
  },
  {
    id: 3,
    title: {
      prefix: "Guze",
      suffix: "Mall"
    },
    description: "Artists! Fuel your creativity with premium art supplies. From brushes to canvases, we have everything an artist needs to bring their vision to life. Shop now for endless inspiration!",
    image: ArtSuppliesImage,
    buttonText: "SHOP NOW",
    redirectTo: "/soon"
  },
  {
    id: 4,
    title: {
      prefix: "Paint",
      suffix: "Guze"
    },
    description: "Unleash the inner artist within you and turn blank canvas into breathtaking masterpieces with our guidance as painting professionals.",
    image: PaintingImage,
    buttonText: "BOOK NOW",
    bookingDetails: {
      service: "PaintGuze",
      locations: ["Art Studio", "Creative Hub", "Workshop Center"],
      services: ["Canvas Painting", "Art Workshop", "Private Session"],
      defaultDescription: "Book your painting session with PaintGuze"
    }
  },
  {
    id: 5,
    title: {
      prefix: "Guze",
      suffix: "Dance"
    },
    description: "Move, groove and express yourself! GUZE's dance classes bring rhythm and passion together, whether you're a beginner or a pro. Sign up now and let your body tell a story.",
    image: DanceImage,
    buttonText: "BOOK NOW",
    bookingDetails: {
      service: "GuzeDance",
      locations: ["Dance Studio", "Main Hall", "Training Center"],
      services: ["Modern dance", "Traditional dance"],
      sessions: ["Group Session", "Private Session"],
      defaultDescription: "Book your dance session with GuzeDance"
    }
  }
];

const ServiceCard = ({ service, isMain, onClick }) => {
  const navigate = useNavigate();

  const handleOrderClick = (e) => {
    e.stopPropagation();
    if (service.redirectTo) {
      navigate(service.redirectTo);
    } else {
      // Prepare booking details and override for PaintGuze or GuzeDance when coming from Services
      let overriddenBookingDetails = service.bookingDetails ? { ...service.bookingDetails } : undefined;

      // PaintGuze override: provide sessions list
      if (overriddenBookingDetails && overriddenBookingDetails.service === 'PaintGuze') {
        overriddenBookingDetails = {
          ...overriddenBookingDetails,
          service: 'PaintGuze',
          mainService: 'PaintGuze',
          services: [
            'Group session',
            'Private session',
            'Kids session',
            'Love birds(couple)'
          ]
        };
      }

      // GuzeDance override: if service explicitly marked or title matches
      const isGuzeDance = (overriddenBookingDetails && overriddenBookingDetails.service === 'GuzeDance') ||
        (service.title && service.title.prefix === 'Guze' && service.title.suffix === 'Dance');

      if (isGuzeDance) {
        overriddenBookingDetails = {
          ...(overriddenBookingDetails || {}),
          service: 'GuzeDance',
          mainService: 'GuzeDance',
          services: [
            'Modern dance',
            'Traditional dance'
          ],
          // Sessions will be used to populate the Sessions dropdown (Group/Private)
          sessions: [
            'Group session',
            'Private session'
          ],
          defaultDescription: 'Book your dance session with GuzeDance'
        };
      }

      navigate('/book', { 
        state: { 
          serviceDetails: overriddenBookingDetails,
          servicePrefix: service.title.prefix,
          serviceSuffix: service.title.suffix,
          serviceImage: service.image,
          serviceDescription: service.description
        } 
      });
    }
  };

  return (
    <div 
      onClick={(e) => {
        // Only allow clicks on desktop (lg breakpoint and above)
        if (window.innerWidth >= 1024) {
          onClick && onClick(e);
        }
      }}
      className={`bg-white rounded-[30px] 
        ${isMain ? 'p-4 sm:p-6 md:p-8' : 'lg:p-3 p-4 sm:p-6'} 
        shadow-xl hover:shadow-2xl transition-all duration-300 
        ${window.innerWidth >= 1024 ? 'hover:transform hover:scale-[1.02] cursor-pointer' : ''} 
        h-full`}
    >
      <div className={`flex flex-col items-center text-center h-full 
        ${isMain ? 'min-h-[500px] sm:min-h-[550px] md:min-h-[700px]' : 'min-h-[400px] sm:min-h-[450px] lg:min-h-[280px]'}`}>
        <h2 className={`${isMain ? 'text-3xl sm:text-4xl md:text-5xl' : 'text-3xl sm:text-4xl lg:text-3xl'} 
          ${!isMain ? 'font-extrabold' : 'font-bold'} 
          mb-6 sm:mb-8 ${isMain ? 'md:mb-10' : 'lg:mb-4'}`}>
          <span className="text-[#333B8A]">{service.title.prefix}</span>
          <span className="text-[#ffb400]">{service.title.suffix}</span>
        </h2>

        <div className={`relative w-full mb-${isMain ? '6 sm:mb-8 md:mb-10' : '3 sm:mb-4'}`}>
          <img 
            src={service.image} 
            alt={`${service.title.prefix} ${service.title.suffix}`}
            className={`w-full 
              ${isMain ? 'h-[200px] sm:h-[300px] md:h-[400px]' : 'h-[200px] sm:h-[300px] lg:h-[160px]'} 
              object-contain transform hover:scale-105 transition-transform duration-300`}
          />
        </div>

        <p className={`text-gray-700 
          ${isMain ? 'text-lg sm:text-lg md:text-lg' : 'text-lg sm:text-lg lg:text-base'} 
          ${isMain ? 'md:max-w-[90%]' : 'lg:line-clamp-4'}
          mb-6 sm:mb-8 ${isMain ? 'md:mb-10' : 'lg:mb-4'}`}>
          {service.description}
        </p>

        <button 
          onClick={handleOrderClick}
          className={`w-full max-w-[90%] bg-[#ffb400] text-white 
            px-6 py-3 sm:py-4 text-base sm:text-lg
            ${isMain ? 'md:px-12 md:py-4 md:text-xl' : ''} 
            rounded-full font-bold hover:bg-[#ffc133] hover:text-[#333B8A]
            transform hover:scale-105 transition-all duration-300 
            shadow-[2px_2px_6px_rgba(0,0,0,0.15)] hover:shadow-[4px_4px_10px_rgba(0,0,0,0.2)]
            mt-auto mx-auto
            ${!isMain && 'lg:hidden'}`}
        >
          {service.buttonText}
        </button>
      </div>
    </div>
  );
};

const ServicesPage = () => {
  const [mainService, setMainService] = useState(services[0]);
  const [animation, setAnimation] = useState('');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  // Add window resize listener
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleServiceClick = (clickedService) => {
    if (isMobile || clickedService.id === mainService.id) return;

    setAnimation('fade-out');
    setTimeout(() => {
      setMainService(clickedService);
      setAnimation('fade-in');
    }, 300);
  };

  const getGridServices = () => {
    return services.filter(service => service.id !== mainService.id);
  };

  return (
    <>
    <Seo
      title="Services"
      description="GUZE services — custom Kustomz footwear, GuzeQuill books, art supplies, painting sessions, and creative experiences in Kigali, Rwanda."
      path="/services"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'Services' },
      ]}
    />
    <div className="bg-[#FEF7DD] min-h-screen pt-20 sm:pt-24 md:pt-28 pb-6 sm:pb-8 md:pb-12 px-3 sm:px-4 md:px-6 lg:px-8">
      {/* Title */}
      <div className="max-w-[1440px] mx-auto mb-6 sm:mb-8 md:mb-12">
        <h1 className="text-3xl sm:text-3xl md:text-4xl font-bold text-[#000000]">Services</h1>
      </div>

      {/* Services Grid Container */}
      <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row gap-4 sm:gap-6 md:gap-8">
        {/* Main Service Card - Only show on desktop */}
        {!isMobile && (
          <div className="lg:w-1/2">
            <div className={`transform transition-all duration-300 ${
              animation === 'fade-out' ? 'opacity-0 scale-95' : 
              animation === 'fade-in' ? 'opacity-100 scale-100' : ''
            }`}>
              <ServiceCard 
                service={mainService} 
                isMain={true}
              />
            </div>
          </div>
        )}

        {/* Services Grid - Show all services on mobile */}
        <div className={`${isMobile ? 'w-full' : 'lg:w-1/2'} grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6`}>
          {(isMobile ? services : getGridServices()).map((service) => (
            <ServiceCard 
              key={service.id}
              service={service}
              isMain={false}
              onClick={() => handleServiceClick(service)}
            />
          ))}
        </div>
      </div>
    </div>
    </>
  );
};

export default ServicesPage;
