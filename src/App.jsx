import { lazy } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { ContentProvider } from "./context/ContentContext";
import { AdminAuthProvider } from "./admin/components/AdminAuthContext";
import ProtectedAdminRoute from "./admin/components/ProtectedAdminRoute";

const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const IndustryDetail = lazy(() => import("./pages/IndustryDetail"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ServicesPage = lazy(() => import("./pages/ServicesPage"));
const WorkPage = lazy(() => import("./pages/WorkPage"));
const TestimonialsPage = lazy(() => import("./pages/TestimonialsPage"));
const PricingPage = lazy(() => import("./pages/PricingPage"));
const BlogPage = lazy(() => import("./pages/BlogPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));

const AdminLogin = lazy(() => import("./admin/pages/AdminLogin"));
const AdminLayout = lazy(() => import("./admin/components/AdminLayout"));
const AdminDashboard = lazy(() => import("./admin/pages/AdminDashboard"));
const AdminLeads = lazy(() => import("./admin/pages/AdminLeads"));
const AdminServices = lazy(() => import("./admin/pages/AdminServices"));
const AdminProjects = lazy(() => import("./admin/pages/AdminProjects"));
const AdminTestimonials = lazy(() => import("./admin/pages/AdminTestimonials"));
const AdminNotifications = lazy(() => import("./admin/pages/AdminNotifications"));
const AdminSettings = lazy(() => import("./admin/pages/AdminSettings"));

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "about-us", element: <AboutPage /> },
      { path: "services", element: <ServicesPage /> },
      { path: "services/:slug", element: <ServiceDetail /> },
      { path: "industries/:slug", element: <IndustryDetail /> },
      { path: "work", element: <WorkPage /> },
      { path: "portfolio", element: <WorkPage /> },
      { path: "work/:slug", element: <ProjectDetail /> },
      { path: "testimonials", element: <TestimonialsPage /> },
      { path: "pricing", element: <PricingPage /> },
      { path: "blog", element: <BlogPage /> },
      { path: "contact", element: <ContactPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/admin",
    element: (
      <ProtectedAdminRoute>
        <AdminLayout />
      </ProtectedAdminRoute>
    ),
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: "leads", element: <AdminLeads /> },
      { path: "services", element: <AdminServices /> },
      { path: "work", element: <AdminProjects /> },
      { path: "testimonials", element: <AdminTestimonials /> },
      { path: "notifications", element: <AdminNotifications /> },
      { path: "settings", element: <AdminSettings /> },
    ],
  },
]);

export default function App() {
  return (
    <ContentProvider>
      <AdminAuthProvider>
        <RouterProvider router={router} />
      </AdminAuthProvider>
    </ContentProvider>
  );
}
