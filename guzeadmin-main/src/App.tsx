import { RouterProvider, createBrowserRouter } from "react-router-dom";
import {
  CreateOrder,
  CreateProduct,
  CreateReview,
  CreateUser,
  EditOrder,
  EditProduct,
  EditReview,
  EditUser,
  HelpDesk,
  HomeLayout,
  Dashboard,
  LandingV2,
  Login,
  Hero,
  Notifications,
  Orders,
  Bookings,
  Products,
  Profile,
  Register,
  Reviews,
  Users,
  Services,
  ArtGallery,
  Contacts,
  Settings,
  SearchResults,
  Transactions,
  Returns,
  ViewProduct,
  CreateGalleryItem,
  ViewGalleryItem,
  EditGalleryItem,
} from "./pages";
import Coupons from "./pages/Coupons";
import CustomOrders from "./pages/CustomOrders";
import ViewUser from "./pages/ViewUser";
import ErrorBoundary from "./components/ErrorBoundary";
import RouteError from "./components/RouteError";
import RequireAuth from "./components/RequireAuth";
const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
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
      { path: "/reviews/:id", element: <EditReview />, errorElement: <RouteError /> },
      { path: "/reviews/create-review", element: <CreateReview />, errorElement: <RouteError /> },
      { path: "/users", element: <Users />, errorElement: <RouteError /> },
      { path: "/users/:id", element: <ViewUser />, errorElement: <RouteError /> },
      { path: "/users/:id/edit", element: <EditUser />, errorElement: <RouteError /> },
      { path: "/users/:id/view", element: <ViewUser />, errorElement: <RouteError /> },
      { path: "/users/create-user", element: <CreateUser />, errorElement: <RouteError /> },
      { path: "/help-desk", element: <HelpDesk />, errorElement: <RouteError /> },
      { path: "/notifications", element: <Notifications />, errorElement: <RouteError /> },
      { path: "/profile", element: <Profile />, errorElement: <RouteError /> },
      { path: "/services", element: <Services />, errorElement: <RouteError /> },
      { path: "/art-gallery", element: <ArtGallery />, errorElement: <RouteError /> },
      { path: "/gallery", element: <ArtGallery />, errorElement: <RouteError /> },
      { path: "/gallery/create", element: <CreateGalleryItem />, errorElement: <RouteError /> },
      { path: "/gallery/:id", element: <ViewGalleryItem />, errorElement: <RouteError /> },
      { path: "/gallery/edit/:id", element: <EditGalleryItem />, errorElement: <RouteError /> },
      { path: "/contacts", element: <Contacts />, errorElement: <RouteError /> },
      { path: "/custom-orders", element: <CustomOrders />, errorElement: <RouteError /> },
      { path: "/search", element: <SearchResults />, errorElement: <RouteError /> },
      { path: "/transactions", element: <Transactions />, errorElement: <RouteError /> },
      { path: "/returns", element: <Returns />, errorElement: <RouteError /> },
      { path: "/hero", element: <Hero />, errorElement: <RouteError /> },
      { path: "/coupon", element: <Coupons />, errorElement: <RouteError /> },
      { path: "/settings", element: <Settings />, errorElement: <RouteError /> },
      { path: "*", element: <div className="p-6">Page not found</div>, errorElement: <RouteError /> },
    ],
    
  },
]);

function App() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  );
}

export default App;
