import { useContext, useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { CartContext } from "~contexts/CartContext";
import { ProductContext } from "~contexts/ProductContext";
import { formatCurrencySync, getSelectedCurrency } from "~components/CurrencySelector";
import LoadingScreen from "~components/LoadingScreen";

const ProductDetails = () => {
  const { id } = useParams();
  const { products } = useContext(ProductContext);
  const { addToCart } = useContext(CartContext);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedPrice, setConvertedPrice] = useState('');
  
  const product = products.find((item) => {
    return item.id === parseInt(id);
  });
  
  useEffect(() => {
    const updateCurrency = () => {
      const currency = getSelectedCurrency();
      setSelectedCurrency(currency);
      
      if (product?.price) {
        // Assuming price might be in USD format, convert to number
        const priceNum = parseFloat(String(product.price).replace(/[^0-9.]/g, '')) || 0;
        // If price is in USD, convert to RWF first (rough estimate: 1 USD = 1250 RWF)
        // Or if already in RWF, use directly
        const rwfPrice = priceNum > 1000 ? priceNum : priceNum * 1250; // Rough conversion
        const formatted = formatCurrencySync(rwfPrice, currency);
        setConvertedPrice(formatted);
      }
    };

    if (product) {
      updateCurrency();
    }

    const handleCurrencyUpdate = () => {
      if (product) updateCurrency();
    };

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
    };
  }, [product]);

  if (!product) {
    return <LoadingScreen fullScreen text="Loading product..." bgClassName="bg-[#FEF7DD]" />;
  }
  const { title, price, description, image } = product;
  return (
    <section className="pt-32 pb-12 lg:py-32 flex items-center">
      <div className="container mx-auto">
        <div className="flex flex-col lg:flex-row items-center lg:justify-between lg:h-screen">
          <div className="flex flex-1 justify-center items-center mb-8 lg:mb-0">
            <img
              className="
                        max-w-[150px] md:max-w-[200px] lg:max-w-sm 
                        max-h-[250px] lg:max-h-sm
                        "
              src={image}
              alt={description}
            />
          </div>
          <div className="flex-1 text-center lg:text-left">
            <h1
              className="
                        first-letter text-xl lg:text-[26px] 
                        font-medium  mb-4 max-w-[450px] mx-auto lg:mx-0
                        "
            >
              {title}
            </h1>
            <div className="text-base md:text-lg lg:text-xl text-red-500 font-medium mb-6">
              {selectedCurrency !== 'RWF' ? (
                <div className="flex flex-col items-center lg:items-start">
                  <span className="text-sm text-gray-500 line-through">$ {price}</span>
                  <span>{convertedPrice || `$ ${price}`}</span>
                </div>
              ) : (
                <span>$ {price}</span>
              )}
            </div>
            <p className="mb-8 text-sm">{description}</p>
            <button
              className="mb-3 bg-primary py-4 px-8 text-white text-base"
              onClick={() => addToCart(product, product.id)}
            >
              Add to chart
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductDetails;
