import { Outlet } from "react-router-dom";
import { Footer, Header, Sidebar } from "../components";

const HomeLayout = () => {
  return (
    <div className="min-h-screen bg-[#eef0f6] p-2 font-sans sm:p-4 lg:p-5">
      <div className="mx-auto flex min-h-[calc(100vh-1rem)] max-w-[1800px] overflow-hidden rounded-[20px] bg-white shadow-guze sm:min-h-[calc(100vh-2rem)] sm:rounded-[30px]">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col bg-white">
          <Header />
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#f8f9fb] px-3 py-3 sm:px-6 sm:py-4 lg:px-8 lg:py-6">
            <Outlet />
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default HomeLayout;
