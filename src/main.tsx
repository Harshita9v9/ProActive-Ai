import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ProactiveProvider } from './hooks/useProactiveData';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProactiveProvider>
      <App />
    </ProactiveProvider>
  </StrictMode>,
);
