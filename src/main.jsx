import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './assets/fonts/roboto.css';
import '../styles.css';
import App from './App.jsx';
import { registerPwaUpdates } from './pwa.js';

registerPwaUpdates(registerSW);

const rootElement = document.getElementById('root');
if (rootElement) {
    createRoot(rootElement).render(
        <StrictMode>
            <App />
        </StrictMode>
    );
}
