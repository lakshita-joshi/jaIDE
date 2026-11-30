/**
 * @file   client/src/main.jsx
 * @layer  config
 * @owner  Frontend (Lakshita)
 * @desc   React application entrypoint mounting the DOM and importing offline Monaco configuration.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './editor/setupMonaco.js';
import './styles/theme.css';
import './styles/app.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
