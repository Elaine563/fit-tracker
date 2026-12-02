/* ================= init ================= */
{ const acc = accRead(); let legacyLang = null; try { legacyLang = JSON.parse(store.get(KEY) || 'null')?.lang; } catch (e) {}
  const saved = store.get(LANG_KEY); LANG = saved || legacyLang || 'en';
  state = loadState(acc.current);
  tourStep = saved || Object.keys(acc.users).length ? UI[LANG].tour.length + 1 : 0; }
applyText();
{ const h = location.hash.slice(1); go(state.user && ROUTES.includes(h) ? h : (state.user ? 'home' : 'welcome')); }
if (!storageOK) toast(t('storage_fail'));
window.__app = {go, openDemo, openAvatar, state: () => state, parseProgram};
/* Android hardware back button (Capacitor): close overlays first, then step back through the app instead of quitting */
try { const App = window.Capacitor?.Plugins?.App;
  if (App) App.addListener('backButton', () => {
    if (!$('#rest').classList.contains('hidden')) return endRest(false);
    if (!$('#picker').classList.contains('hidden')) return $('#picker').classList.add('hidden');
    if (!$('#viewer').classList.contains('hidden')) return $('#v-close').click();
    if (route === 'welcome') { if (tourStep > 0 && tourStep <= UI[LANG].tour.length) { $('#tw-back').click(); return; } return App.exitApp(); }
    if (route === 'auth') return $('#a-back').click();
    if (route === 'onb' && onbStep === 2) return $('#o-back').click();
    if (route === 'match') return $('#m-back').click();
    if (route !== 'home' && state.user && state.onboarded) return go('home');
    App.exitApp();
  });
} catch (e) {}
