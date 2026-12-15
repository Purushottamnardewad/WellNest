import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import { Toasts } from './components/shared/Toasts.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import '@fontsource-variable/inter';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <App />
        <Toasts />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
