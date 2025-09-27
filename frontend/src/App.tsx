// src/App.tsx
import { RouterProvider } from "react-router-dom";
import { router } from "./routes";
import ModalRoot from "./components/common/ModalRoot";

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <ModalRoot /> {}
    </>
  );
}
