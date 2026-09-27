import { lazy, Suspense } from "react";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import HomeLayout from "./pages/HomeLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import RouteError from "./components/RouteError";
import RequireAuth from "./components/RequireAuth";

const CreateOrder = lazy(() => import("./pages/CreateOrder"));
const CreateProduct = lazy(() => import("./pages/CreateProduct"));
const CreateReview = lazy(() => import("./pages/CreateReview"));
const RequestReview = lazy(() => import("./pages/RequestReview"));
const CreateUser = lazy(() => import("./pages/CreateUser"));
const EditOrder = lazy(() => import("./pages/EditOrder"));
const EditProduct = lazy(() => import("./pages/EditProduct"));
const EditReview = lazy(() => import("./pages/EditReview"));
const EditUser = lazy(() => import("./pages/EditUser"));
const HelpDesk = lazy(() => import("./pages/HelpDesk"));
const Dashboard = lazy(() => import("./pages/Landing"));
const LandingV2 = lazy(() => import("./pages/LandingV2"));
const Login = lazy(() => import("./pages/Login"));
const Verify = lazy(() => import("./pages/Verify"));
const Hero = lazy(() => import("./pages/Hero"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Orders = lazy(() => import("./pages/Orders"));
const Bookings = lazy(() => import("./pages/Bookings"));
const Products = lazy(() => import("./pages/Products"));
const Profile = lazy(() => import("./pages/Profile"));
const Register = lazy(() => import("./pages/Register"));
const Reviews = lazy(() => import("./pages/Reviews"));
const Users = lazy(() => import("./pages/Users"));
const Services = lazy(() => import("./pages/Services"));
const ArtGallery = lazy(() => import("./pages/ArtGallery"));
const Contacts = lazy(() => import("./pages/Contacts"));
const Settings = lazy(() => import("./pages/Settings"));
const MobileApp = lazy(() => import("./pages/MobileApp"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const Transactions = lazy(() => import("./pages/Transactions"));
const Payments = lazy(() => import("./pages/Payments"));
const Returns = lazy(() => import("./pages/Returns"));
const ViewProduct = lazy(() => import("./pages/ViewProduct"));
const CreateGalleryItem = lazy(() => import("./pages/CreateGalleryItem"));
const ViewGalleryItem = lazy(() => import("./pages/ViewGalleryItem"));
const EditGalleryItem = lazy(() => import("./pages/EditGalleryItem"));
const PricingRegions = lazy(() => import("./pages/PricingRegions"));
const DeliveryFees = lazy(() => import("./pages/DeliveryFees"));
const Emails = lazy(() => import("./pages/Emails"));
const Coupons = lazy(() => import("./pages/Coupons"));
const CustomOrders = lazy(() => import("./pages/CustomOrders"));
const ViewUser = lazy(() => import("./pages/ViewUser"));

const PageLoader = () => (
  <div className="flex min-h-[40vh] items-center justify-center bg-[#f8f9fb]">
    <p className="text-sm font-medium text-gray-600">Loading page...</p>
  </div>
);

function routerBasename() {
  const base = import.meta.env.BASE_URL || '/';
  if (base === './' || base === '.' || base === '/') return undefined;
  return base.replace(/\/$/, '');
}

const router = createBrowserRouter(
  [
  {
    path: "/login",
    element: <Login />,
    errorElement: <RouteError />,
  },
  {
    path: "/verify",
    element: <Verify />,
    errorElement: <RouteError />,
  },
  {
    path: "/register",
    element: <Register />,
    errorElement: <RouteError />,
  },
  {
    path: "/",
    element: (
      <RequireAuth>
        <HomeLayout />
      </RequireAuth>
    ),
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Dashboard />, errorElement: <RouteError /> },
      { path: "/landing-v2", element: <LandingV2 />, errorElement: <RouteError /> },
      { path: "/products", element: <Products />, errorElement: <RouteError /> },
      { path: "/products/create-product", element: <CreateProduct />, errorElement: <RouteError /> },
      { path: "/products/:id", element: <ViewProduct />, errorElement: <RouteError /> },
      { path: "/products/edit/:id", element: <EditProduct />, errorElement: <RouteError /> },
      { path: "/orders", element: <Orders />, errorElement: <RouteError /> },
      { path: "/orders/create-order", element: <CreateOrder />, errorElement: <RouteError /> },
      { path: "/orders/1", element: <EditOrder />, errorElement: <RouteError /> },
      { path: "/bookings", element: <Bookings />, errorElement: <RouteError /> },
      { path: "/bookings/create-booking", element: <Bookings />, errorElement: <RouteError /> },
      { path: "/services", element: <Services />, errorElement: <RouteError /> },
      { path: "/services/create-service", element: <Services />, errorElement: <RouteError /> },
      { path: "/reviews", element: <Reviews />, errorElement: <RouteError /> },
      { path: "/reviews/create-review", element: <CreateReview />, errorElement: <RouteError /> },
      { path: "/reviews/request", element: <RequestReview />, errorElement: <RouteError /> },
      { path: "/reviews/:id", element: <EditReview />, errorElement: <RouteError /> },
      { path: "/users", element: <Users />, errorElement: <RouteError /> },
      { path: "/users/:id", element: <ViewUser />, errorElement: <RouteError /> },
      { path: "/users/:id/edit", element: <EditUser />, errorElement: <RouteError /> },
      { path: "/users/:id/view", element: <ViewUser />, errorElement: <RouteError /> },
      { path: "/users/create-user", element: <CreateUser />, errorElement: <RouteError /> },
      { path: "/help-desk", element: <HelpDesk />, errorElement: <RouteError /> },
      { path: "/notifications", element: <Notifications />, errorElement: <RouteError /> },
      { path: "/profile", element: <Profile />, errorElement: <RouteError /> },
      { path: "/art-gallery", element: <ArtGallery />, errorElement: <RouteError /> },
      { path: "/gallery", element: <ArtGallery />, errorElement: <RouteError /> },
      { path: "/gallery/create", element: <CreateGalleryItem />, errorElement: <RouteError /> },
      { path: "/gallery/:id", element: <ViewGalleryItem />, errorElement: <RouteError /> },
      { path: "/gallery/edit/:id", element: <EditGalleryItem />, errorElement: <RouteError /> },
      { path: "/contacts", element: <Contacts />, errorElement: <RouteError /> },
      { path: "/custom-orders", element: <CustomOrders />, errorElement: <RouteError /> },
      { path: "/search", element: <SearchResults />, errorElement: <RouteError /> },
      { path: "/transactions", element: <Transactions />, errorElement: <RouteError /> },
      { path: "/payments", element: <Payments />, errorElement: <RouteError /> },
      { path: "/returns", element: <Returns />, errorElement: <RouteError /> },
      { path: "/hero", element: <Hero />, errorElement: <RouteError /> },
      { path: "/coupon", element: <Coupons />, errorElement: <RouteError /> },
      { path: "/delivery-fees", element: <DeliveryFees />, errorElement: <RouteError /> },
      { path: "/pricing-regions", element: <PricingRegions />, errorElement: <RouteError /> },
      { path: "/emails", element: <Emails />, errorElement: <RouteError /> },
      { path: "/mobile-app", element: <MobileApp />, errorElement: <RouteError /> },
      { path: "/settings", element: <Settings />, errorElement: <RouteError /> },
      { path: "*", element: <div className="p-6">Page not found</div>, errorElement: <RouteError /> },
    ],
  },
  ],
  { basename: routerBasename() }
);

function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <RouterProvider router={router} />
      </Suspense>
    </ErrorBoundary>
  );
}

export default App;
