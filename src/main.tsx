import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '@/App';
import { initObservability } from '@/utils/observability';
import { enforceHttpsInBrowser } from '@/utils/httpsUtils';
import '@/index.css';

enforceHttpsInBrowser();
initObservability();

const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
