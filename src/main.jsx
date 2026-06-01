import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/animations.css';
import './styles/base.css';
import './styles/home.css';
import './styles/schedule.css';
import './styles/practice.css';
import './styles/mock.css';
import './styles/theme.css';

document.documentElement.dataset.theme = 'dark';
document.documentElement.style.colorScheme = 'dark';
localStorage.removeItem('let-theme');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
