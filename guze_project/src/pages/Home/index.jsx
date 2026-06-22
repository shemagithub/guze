import { useContext, useEffect, useState } from "react";
import Hero from "~containers/Hero";
import { ProductContext } from "~contexts/ProductContext";
import LoadingScreen from "~components/LoadingScreen";

const Home = () => {
  const { products } = useContext(ProductContext);
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      if (products) {
        setItems(products);
      }
      setIsLoading(false);
    } catch (error) {
      console.error("Error loading products:", error);
      setIsLoading(false);
    }
  }, [products]);

  if (isLoading) {
    return <LoadingScreen fullScreen text="Loading..." bgClassName="bg-[#FEF7DD]" />;
  }

  return (
    <div className=" bg-[#FEF7DD]">
      {/* Hero Section */}
      <Hero />

    </div>
  );
};

export default Home;
