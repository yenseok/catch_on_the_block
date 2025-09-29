import { createBrowserRouter } from "react-router-dom";
import Home from "../pages/Home.tsx";
import Login from "../pages/Login.tsx";
import Signup from "../pages/Signup.tsx";
import Fusion from "../pages/Fusion.tsx";
import ItemRegisterPage from "./../pages/market/ItemRegisterPage";
import ItemDetailPage from "../pages/market/ItemDetailPage.tsx";
import Inventory from "./../pages/Inventory";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <Signup />,
  },

  {
    path: "/fusion",
    element: <Fusion />,
  },
  {
    path: "/market/register",
    element: <ItemRegisterPage></ItemRegisterPage>,
  },
  {
    path: "/market/item/:id",
    element: <ItemDetailPage></ItemDetailPage>,
  },
  {
    path: "/inventory",
    element: <Inventory></Inventory>,
  },
]);
