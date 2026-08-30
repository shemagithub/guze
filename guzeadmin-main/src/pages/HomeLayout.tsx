import { Outlet } from "react-router-dom";
import { Footer, Header, Sidebar } from "../components";

const HomeLayout = () => {
  return (
    <div className="h-screen overflow-hidden bg-[#eef0f6] p-1.5 font-sans sm:p-2 lg:p-3">
      <div className="flex h-full max-h-full w-full overflow-hidden rounded-[16px] bg-white shadow-guze sm:rounded-[24px]">
        <Sidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white">
          <Header />
          <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#f8f9fb] px-3 py-3 sm:px-5 sm:py-4 lg:px-6 lg:py-5 xl:px-8">
            <Outlet />
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default HomeLayout;
