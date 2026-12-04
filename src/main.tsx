import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Ignore uncaught errors/rejections injected by third-party browser extensions (e.g. MetaMask inpage.js)
const isExtensionError = (msg: string, source?: string): boolean =>
  Boolean(
    (source && /^(chrome|moz|safari)-extension:\/\//i.test(source)) ||
      /(chrome|moz|safari)-extension:\/\/|Failed to connect to MetaMask/i.test(msg),
  );

window.addEventListener(
  'error',
  (event) => {
    const errText = event.error instanceof Error ? `${event.error.message} ${event.error.stack ?? ''}` : '';
    if (isExtensionError(`${event.message || ''} ${errText}`, event.filename)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true,
);

window.addEventListener(
  'unhandledrejection',
  (event) => {
    const reason = event.reason;
    const msg = reason instanceof Error ? reason.message : String(reason ?? '');
    const stack = reason instanceof Error ? reason.stack ?? '' : '';
    if (isExtensionError(msg, stack) || /chrome-extension:\/\//i.test(stack)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true,
);

createRoot(document.getElementById('root')!).render(<App />);
