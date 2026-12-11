import { mount } from './boot';
import { App } from './App';
import { LEGACY_HASH, PAGE_PATH } from './pages/routes';

// Links of the single-page era (/#equipos, /#draft) open their own page now.
const moved = LEGACY_HASH[window.location.hash];
if (moved) window.location.replace(PAGE_PATH[moved]);
else mount(<App />);
