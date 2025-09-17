import { createBrowserRouter } from "react-router-dom";
import FusionPage from "../pages/FusionPage";
import InventoryPage from "../pages/InventoryPage";
import HomePageDashboard from "./../pages/HomePageDashboard";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <HomePageDashboard />,
  },
  {
    path: "/fusion",
    element: <FusionPage />,
  },
  {
    path: "/inventory",
    element: <InventoryPage />,
  },
]);
