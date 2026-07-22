import { useState, useEffect } from 'react';
import { FaArrowLeft, FaPaintBrush, FaShoePrints, FaHeart, FaUsers, FaAward, FaRocket, FaGlobe } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import LoadingScreen from '~components/LoadingScreen';
import Seo from '~components/SEO/Seo';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const toAbsoluteMediaUrl = (input) => {
  if (!input) return undefined;
  const url = String(input).trim();
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  if (url.startsWith('/')) return `${BACKEND_ORIGIN}${url}`;
  if (url.startsWith('logoImage/') || url.startsWith('profileImage/') || url.startsWith('memberImage/')) {
    return `${BACKEND_ORIGIN}/${url}`;
  }
  return url;
};

const AboutUsPage = () => {
  const [activeTab, setActiveTab] = useState('story');
  const [companyInfo, setCompanyInfo] = useState({
    company_name: 'GUZE',
    company_logo_url: '',
    founded_year: '',
    company_tagline: '',
    company_description: '',
    mission_statement: '',
    vision_statement: ''
  });
  const [teamMembers, setTeamMembers] = useState([]);
  const [companyValues, setCompanyValues] = useState([]);
  const [contactInfo, setContactInfo] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCompanyData = async () => {
      try {
        setLoading(true);
        
        // Fetch basic company info
        const basicRes = await fetch(`${API_BASE_URL}/company-settings/public/basic`);
        const basicData = await basicRes.json();
        if (basicData?.success) {
          setCompanyInfo(basicData.data);
        }

        // Fetch team members
        const teamRes = await fetch(`${API_BASE_URL}/company-settings/public/team`);
        const teamData = await teamRes.json();
        if (teamData?.success) {
          setTeamMembers(teamData.data || []);
        }

        // Fetch company values
        const valuesRes = await fetch(`${API_BASE_URL}/company-settings/public/values`);
        const valuesData = await valuesRes.json();
        if (valuesData?.success) {
          setCompanyValues(valuesData.data || []);
        }

        // Fetch contact info
        const contactRes = await fetch(`${API_BASE_URL}/company-settings/public/contact`);
        const contactData = await contactRes.json();
        if (contactData?.success) {
          setContactInfo(contactData.data || {});
        }
      } catch (error) {
        console.error('Error fetching company data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCompanyData();
  }, []);

  const tabs = [
    { id: 'story', label: 'Our Story', icon: FaHeart },
    { id: 'mission', label: 'Mission & Vision', icon: FaRocket },
    { id: 'team', label: 'Our Team', icon: FaUsers }
  ];

  const services = [
    {
      icon: FaShoePrints,
      title: 'Custom Shoes',
      description: 'Personalized footwear that reflects your unique style and personality.',
      color: 'from-blue-500 to-purple-600'
    },
    {
      icon: FaPaintBrush,
      title: 'Art Gallery',
      description: 'Curated collection of vibrant graphic art and custom designs.',
      color: 'from-pink-500 to-red-600'
    },
    {
      icon: FaHeart,
      title: 'Exclusive Items',
      description: 'Limited edition fashion pieces crafted with exceptional attention to detail.',
      color: 'from-green-500 to-teal-600'
    }
  ];

  // Use backend values if available, otherwise fallback to default
  const values = companyValues.length > 0 ? companyValues.map(value => ({
    title: value.title || 'Value',
    description: value.description || 'Our core value',
    icon: value.icon || '⭐'
  })) : [
    {
      title: 'Creativity',
      description: 'We believe in pushing boundaries and exploring new possibilities in design.',
      icon: '🎨'
    },
    {
      title: 'Quality',
      description: 'Every product is crafted with meticulous attention to detail and premium materials.',
      icon: '⭐'
    },
    {
      title: 'Innovation',
      description: 'We continuously evolve our techniques and embrace cutting-edge technology.',
      icon: '🚀'
    },
    {
      title: 'Customer Focus',
      description: 'Your satisfaction and unique vision are at the heart of everything we do.',
      icon: '💝'
    }
  ];

  // Use backend team members if available, otherwise fallback to default
  const displayTeamMembers = teamMembers.length > 0 ? teamMembers.map(member => ({
    name: member.name || 'Team Member',
    role: member.role || 'Team Member',
    image: toAbsoluteMediaUrl(member.profile_image_url) || '/api/placeholder/200/200',
    description: member.bio || 'Dedicated team member contributing to our success.'
  })) : [
    {
      name: 'Alex Johnson',
      role: 'Founder & Creative Director',
      image: '/api/placeholder/200/200',
      description: 'Visionary leader with 10+ years in fashion design and custom manufacturing.'
    },
    {
      name: 'Sarah Chen',
      role: 'Lead Designer',
      image: '/api/placeholder/200/200',
      description: 'Award-winning designer specializing in sustainable fashion and innovative materials.'
    },
    {
      name: 'Marcus Rodriguez',
      role: 'Production Manager',
      image: '/api/placeholder/200/200',
      description: 'Expert craftsman ensuring every product meets our high standards of quality.'
    },
    {
      name: 'Emma Thompson',
      role: 'Customer Experience Lead',
      image: '/api/placeholder/200/200',
      description: 'Dedicated to creating exceptional experiences for every customer interaction.'
    }
  ];

  if (loading) {
    return <LoadingScreen fullScreen text="Loading company information..." bgClassName="bg-[#FEF7DD]" />;
  }

  return (
    <>
    <Seo
      title="About Us"
      description="Learn about GUZE Kustomz — a creative brand in Kigali, Rwanda offering custom fashion, art, and design services built around your unique style."
      path="/aboutus"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'About Us' },
      ]}
    />
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-8 sm:mb-12">
          {companyInfo.company_logo_url && (
            <div className="mb-6">
              <img 
                src={toAbsoluteMediaUrl(companyInfo.company_logo_url)} 
                alt={companyInfo.company_name} 
                className="h-16 w-auto mx-auto object-contain"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
          )}
          
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-black mb-4 sm:mb-6 font-['Montserrat']">
            About 
          </h1>
          <h1 className="text-[100px] sm:text-8xl md:text-8xl lg:text-[120px] font-bold text-[#333B8A] 
          leading-none mb-3 sm:mb-4 md:mb-6 lg:mb-8 font-['Montserrat']">
          {companyInfo.company_name}
        </h1>
          
          <p className="text-lg sm:text-xl md:text-2xl text-black font-medium max-w-4xl mx-auto leading-relaxed">
            {companyInfo.company_tagline || companyInfo.company_description || 'Where creativity meets craftsmanship. We specialize in bringing your unique style to life through custom fashion, bespoke shoe designs, and vibrant graphic art.'}
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap justify-center gap-2 sm:gap-4 mb-8 sm:mb-12">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-3 rounded-full font-semibold transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-[#FFA500] text-white shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]'
                  : 'bg-white text-black hover:bg-gray-100 shadow-[1px_1px_0_0_rgba(0,0,0,0.8)]'
              }`}
            >
              <tab.icon className="text-sm sm:text-base" />
              <span className="text-sm sm:text-base">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 md:p-12 shadow-[4px_4px_0_0_rgba(0,0,0,0.8)]">
          
          {/* Our Story Tab */}
          {activeTab === 'story' && (
            <div className="space-y-8">
              <div className="text-center mb-8">
                <h2 className="text-3xl sm:text-4xl font-bold text-black mb-4">Our Story</h2>
                <div className="w-24 h-1 bg-[#FFA500] mx-auto rounded-full"></div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                <div>
                  <h3 className="text-2xl font-bold text-black mb-4">Founded in {companyInfo.founded_year || '2020'}</h3>
                  <p className="text-black text-lg leading-relaxed mb-6">
                    {companyInfo.company_description || 'GUZE was born from a simple yet powerful vision: to empower individuals to express their unique style through innovative custom designs and exceptional craftsmanship.'}
                  </p>
                  <p className="text-black text-lg leading-relaxed mb-6">
                    {companyInfo.mission_statement || 'What started as a small workshop has grown into a thriving community of creators, designers, and style enthusiasts who believe that fashion should be as unique as the person wearing it.'}
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-[#FFA500]">1000+</div>
                      <div className="text-black font-medium">Happy Customers</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-[#FFA500]">5000+</div>
                      <div className="text-black font-medium">Custom Designs</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-[#FFA500]">50+</div>
                      <div className="text-black font-medium">Countries Served</div>
                    </div>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-[#FFA500] to-[#ffc133] rounded-2xl p-8 text-center">
                  <FaGlobe className="text-6xl text-white mx-auto mb-4" />
                  <h4 className="text-2xl font-bold text-white mb-2">Global Reach</h4>
                  <p className="text-white text-lg">
                    From our workshop in Rwanda to customers worldwide, we're building a global community of style enthusiasts.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Mission & Vision Tab */}
          {activeTab === 'mission' && (
            <div className="space-y-8">
              <div className="text-center mb-8">
                <h2 className="text-3xl sm:text-4xl font-bold text-black mb-4">Mission & Vision</h2>
                <div className="w-24 h-1 bg-[#FFA500] mx-auto rounded-full"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl p-6 sm:p-8 text-white">
                  <FaRocket className="text-4xl mb-4" />
                  <h3 className="text-2xl font-bold mb-4">Our Mission</h3>
                  <p className="text-lg leading-relaxed">
                    {companyInfo.mission_statement || 'To empower individuals to express their unique style through innovative custom designs and exceptional craftsmanship, making personalized fashion accessible to everyone.'}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-green-500 to-teal-600 rounded-2xl p-6 sm:p-8 text-white">
                  <FaGlobe className="text-4xl mb-4" />
                  <h3 className="text-2xl font-bold mb-4">Our Vision</h3>
                  <p className="text-lg leading-relaxed">
                    {companyInfo.vision_statement || 'To become the leading platform for custom design services, inspiring creativity and self-expression worldwide while maintaining our commitment to quality and sustainability.'}
                  </p>
                </div>
              </div>

              <div className="text-center">
                <h3 className="text-2xl font-bold text-black mb-6">What We Do</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {services.map((service, index) => (
                    <div key={index} className="text-center">
                      <div className={`w-16 h-16 bg-gradient-to-br ${service.color} rounded-full flex items-center justify-center mx-auto mb-4`}>
                        <service.icon className="text-2xl text-white" />
                      </div>
                      <h4 className="text-xl font-bold text-black mb-2">{service.title}</h4>
                      <p className="text-black">{service.description}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

       

          {/* Our Team Tab */}
          {activeTab === 'team' && (
            <div className="space-y-8">
              <div className="text-center mb-8">
                <h2 className="text-3xl sm:text-4xl font-bold text-black mb-4">Meet Our Team</h2>
                <div className="w-24 h-1 bg-[#FFA500] mx-auto rounded-full"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {displayTeamMembers.map((member, index) => (
                  <div key={index} className="text-center">
                    <div className="w-32 h-32 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full mx-auto mb-4 flex items-center justify-center overflow-hidden">
                      <img 
                        src={member.image} 
                        alt={member.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextElementSibling.style.display = 'flex';
                        }}
                      />
                      <div className="hidden w-full h-full bg-gradient-to-br from-[#FFA500] to-[#ffc133] items-center justify-center text-white text-2xl font-bold">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-black mb-1">{member.name}</h3>
                    <p className="text-[#FFA500] font-semibold mb-3">{member.role}</p>
                    <p className="text-black text-sm leading-relaxed">{member.description}</p>
                  </div>
                ))}
              </div>

              <div className="text-center bg-white border-2 border-black rounded-2xl p-8">
                <h3 className="text-2xl font-bold text-black mb-4">Join Our Team</h3>
                <p className="text-black text-lg mb-6">
                  We're always looking for passionate individuals who share our vision of creating exceptional custom designs.
                </p>
                <Link 
                  to="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#FFA500] text-white rounded-full font-semibold hover:bg-[#ffc133] transition-colors duration-200 shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
                >
                  <FaUsers className="text-lg" />
                  Contact Us
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-12 sm:mt-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-black mb-4">Ready to Create Something Amazing?</h2>
          <p className="text-black text-lg mb-8 max-w-2xl mx-auto">
            Join thousands of satisfied customers who have brought their unique vision to life with {companyInfo.company_name}.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              to="/store"
              className="px-8 py-3 bg-[#FFA500] text-white rounded-full font-semibold hover:bg-[#ffc133] transition-colors duration-200 shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
            >
              Explore Our Store
            </Link>
            <Link 
              to="/contact"
              className="px-8 py-3 bg-white text-black border-2 border-black rounded-full font-semibold hover:bg-gray-100 transition-colors duration-200 shadow-[2px_2px_0_0_rgba(0,0,0,0.8)]"
            >
              Get in Touch
            </Link>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default AboutUsPage;
