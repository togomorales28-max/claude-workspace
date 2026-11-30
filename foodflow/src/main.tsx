import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './app/router';
import { initPwa } from './lib/pwa';
import './styles/index.css';

initPwa();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Toaster position={window.matchMedia('(min-width: 1024px)').matches ? 'bottom-left' : 'top-center'} richColors closeButton />
  </StrictMode>,
);

