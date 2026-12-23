import { useCallback, useEffect, useState } from 'react';
import ChildApp from './ChildApp.jsx';
import GsApp from './gs/GsApp.jsx';
import { GS } from './gs/programme.js';
import { CP } from './cp/programme.js';
import Catalogue, { isCatalogueRoute } from './catalogue/Catalogue.jsx';
import { useRoute } from './lib/route.js';
import Piou from './components/Piou.jsx';
import { api, getToken, setToken } from './lib/api.js';
import { ChildLogin, ParentLogin, Welcome } from './screens/Auth.jsx';
import ParentApp from './screens/Parent.jsx';
import AdminApp from './screens/Admin.jsx';

// Le compte enfant est gardé sur la tablette pour pouvoir réviser même sans internet.
const ME_KEY = 'premier-envol-me';

const PARCOURS = { gs: GS, cp: CP };

function cacheMe(me) {
  try {
    if (me?.role === 'child') {
      const { progress, ...child } = me.child;
      localStorage.setItem(ME_KEY, JSON.stringify({ role: 'child', child, week: me.week, weeks: me.weeks ?? [] }));
    } else {
      localStorage.removeItem(ME_KEY);
    }
  } catch {
    // Pas de stockage : pas de mode hors ligne.
  }
}

function cachedMe() {
  try {
    return JSON.parse(localStorage.getItem(ME_KEY));
  } catch {
    return null;
  }
}

export default function App() {
  const [auth, setAuth] = useState({ status: 'loading' });
  const [screen, setScreen] = useState('welcome');
  const route = useRoute();

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setAuth({ status: 'out' });
      return;
    }
    try {
      const me = await api('me');
      cacheMe(me);
      setAuth({ status: me.role, me });
    } catch (e) {
      const cached = cachedMe();
      if (e.status === 402) {
        // Accès terminé (fin d'essai) : on garde la connexion pour reprendre dès que l'accès revient.
        cacheMe(null);
        setAuth({ status: 'paused', message: e.message });
      } else if (e.status === 0 && cached?.role === 'child') {
        setAuth({ status: 'child', me: cached });
      } else if (e.status === 0 || e.status >= 500) {
        setAuth({ status: 'error', message: e.message });
      } else {
        setToken(null);
        cacheMe(null);
        setAuth({ status: 'out' });
      }
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function loggedIn(token) {
    setToken(token);
    setAuth({ status: 'loading' });
    refresh();
  }

  const logout = useCallback(async () => {
    try {
      await api('logout');
    } catch {
      // Même hors ligne, on oublie la connexion sur cet appareil.
    }
    setToken(null);
    cacheMe(null);
    setScreen('welcome');
    setAuth({ status: 'out' });
  }, []);

  const expired = useCallback(() => {
    setToken(null);
    cacheMe(null);
    setScreen('welcome');
    setAuth({ status: 'out' });
  }, []);

  // L'espace admin a sa propre connexion, indépendante du compte parent ou enfant de l'appareil.
  if (route.path === '/admin') return <AdminApp />;

  switch (auth.status) {
    case 'loading':
      return (
        <main className="screen center">
          <Piou size={110} mood="think" />
          <p className="muted">Chargement…</p>
        </main>
      );
    case 'error':
      return (
        <main className="screen center">
          <Piou size={110} mood="oops" />
          <p>{auth.message}</p>
          <button type="button" className="primary-btn" onClick={() => { setAuth({ status: 'loading' }); refresh(); }}>Réessayer</button>
        </main>
      );
    case 'paused':
      return <AccessEnded message={auth.message} onRetry={() => { setAuth({ status: 'loading' }); refresh(); }} onLogout={logout} />;
    case 'child':
      // Grande section et CP : une appli à part, en jeux (consignes dites par Piou, on répond en touchant).
      if (PARCOURS[auth.me.child.level]) return <GsApp key={auth.me.child.id} parcours={PARCOURS[auth.me.child.level]} child={auth.me.child} onLogout={logout} onExpired={expired} />;
      return <ChildApp key={auth.me.child.id} child={auth.me.child} week={auth.me.week ?? null} weeks={auth.me.weeks ?? []} onLogout={logout} onExpired={expired} />;
    case 'parent':
      if (auth.me.access?.expired) {
        return <AccessEnded parent message="Votre période d’essai est terminée. Contactez-nous pour continuer à utiliser Piou : les comptes et la progression de vos enfants sont gardés." onRetry={() => { setAuth({ status: 'loading' }); refresh(); }} onLogout={logout} />;
      }
      if (isCatalogueRoute(route.path)) return <Catalogue route={route} role="parent" />;
      return <ParentApp me={auth.me} onRefresh={refresh} onLogout={logout} />;
    default:
      if (screen === 'child') return <ChildLogin onToken={loggedIn} onBack={() => setScreen('welcome')} />;
      if (screen === 'parent') return <ParentLogin onToken={loggedIn} onBack={() => setScreen('welcome')} />;
      return <Welcome onChild={() => setScreen('child')} onParent={() => setScreen('parent')} />;
  }
}

// Fin de l'essai gratuit (ou abonnement terminé) : rien n'est effacé, l'accès reprend dès que l'admin le rouvre.
function AccessEnded({ message, parent = false, onRetry, onLogout }) {
  return (
    <main className="screen center access-ended">
      <Piou size={110} mood="think" />
      <h2>{parent ? 'Fin de l’essai gratuit' : 'Piou fait une pause'}</h2>
      <p>{message}</p>
      <button type="button" className="primary-btn" onClick={onRetry}>Réessayer</button>
      <button type="button" className="secondary-btn" onClick={onLogout}>Se déconnecter</button>
    </main>
  );
}
