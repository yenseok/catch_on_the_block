import { createBrowserRouter } from "react-router-dom";
import FusionPage from "../pages/FusionPage";
import HomePage from "./../pages/HomePage";
import InventoryPage from "../pages/InventoryPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <HomePage></HomePage>,
  },
  {
    path: "/fusion",
    element: <FusionPage></FusionPage>,
  },
  {
    path: "/inventory",
    element: <InventoryPage></InventoryPage>,
  },
]);
