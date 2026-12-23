import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/noto-sans/400.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import './styles.css';
import { hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';

const data = JSON.parse(document.getElementById('data').textContent);
hydrateRoot(document.getElementById('root'), <BrowserRouter><App data={data} /></BrowserRouter>);
