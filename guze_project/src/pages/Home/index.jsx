import Hero from "~containers/Hero";
import Seo from "~components/SEO/Seo";

const HOME_BREADCRUMBS = [{ name: 'Home', path: '/' }];

const Home = () => (
  <>
    <Seo
      title="Custom Art & Design Services in Kigali"
      description="GUZE Kustomz — custom shoes, fashion design, art supplies, and creative services in Kigali, Rwanda. Shop bespoke designs, start a custom order, or book a painting session."
      path="/"
      includeSiteSchemas
      breadcrumbs={HOME_BREADCRUMBS}
    />
    <div className="bg-[#FEF7DD]">
      <Hero />
    </div>
  </>
);

export default Home;
