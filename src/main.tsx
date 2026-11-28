import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource-variable/inter/opsz.css';
import './ui/styles/tokens.css';
import './ui/styles/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';

// `?demo=config-error` is a demo switch only. No applicant data is ever read from or written to the URL.
const demoConfigError = new URLSearchParams(window.location.search).get('demo') === 'config-error';

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App
        showInvalidConfigs={import.meta.env.DEV || demoConfigError}
        startWithConfigError={demoConfigError}
      />
    </StrictMode>,
  );
}
