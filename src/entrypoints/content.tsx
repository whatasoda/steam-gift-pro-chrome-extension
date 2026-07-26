import '../../assets/logo.png';
import '../manifest.json';

import { createRoot } from 'react-dom/client';
import { Router } from '../content/router';
import { fetch } from '../lib/custom-fetch';

window.fetch = fetch;

const render = () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  createRoot(container).render(<Router />);
};

render();
