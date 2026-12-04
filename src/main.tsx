import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

const bootLoader = document.getElementById('nb-boot-loader');
if (bootLoader) {
  requestAnimationFrame(() => {
    bootLoader.classList.add('nb-boot-hide');
    window.setTimeout(() => bootLoader.remove(), 260);
  });
}
