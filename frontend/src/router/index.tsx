import { createBrowserRouter } from 'react-router-dom';
import GLBViewer from '../pages/GLBViewer';
import { FusionPage } from '../pages/FusionPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <GLBViewer />,
  },
  {
    path: '/fusion',
    element: <FusionPage />,
  },
]);