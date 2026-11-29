import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import WhatsAppFloat from "../components/WhatsAppFloat";
import ScrollToTop from "../components/ScrollToTop";

function PageLoader() {
  return (
    <div role="status" className="grid min-h-[70svh] place-items-center pt-24">
      <LoaderCircle aria-hidden="true" className="size-8 animate-spin text-spark" />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

export default function MainLayout() {
  return (
    <>
      <a
        href="#main-content"
        className="fixed top-3 left-3 z-[60] -translate-y-24 rounded-full bg-ink px-5 py-3 font-sub text-sm font-semibold text-white transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppFloat />
    </>
  );
}
