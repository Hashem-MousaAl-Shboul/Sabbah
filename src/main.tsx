import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '@/App';
import { initObservability } from '@/utils/observability';
import '@/index.css';

initObservability();

const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
