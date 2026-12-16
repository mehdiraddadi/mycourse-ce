import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { navigate } from '../lib/route.js';
import { PasswordInput } from './Auth.jsx';
import { TopBar } from './Lessons.jsx';

// Espace admin (#/admin) : sa connexion est gardée à part de celle du parent ou de l'enfant de l'appareil.
const ADMIN_TOKEN_KEY = 'premier-envol-admin-token';

function getAdminToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Stockage indisponible : il faudra se reconnecter.
  }
}

const adminApi = (action, params = {}) => api(action, { ...params, token: getAdminToken() });

export default function AdminApp() {
  const [token, setToken] = useState(getAdminToken);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const logout = useCallback(() => {
    adminApi('logout').catch(() => {});
    setAdminToken(null);
    setToken(null);
    setData(null);
  }, []);

  // Toutes les actions admin renvoient l'état complet à jour.
  const call = useCallback(async (action, params) => {
    try {
      const next = await adminApi(action, params);
      setData(next);
      setError('');
      return true;
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        setAdminToken(null);
        setToken(null);
      }
      setError(e.message);
      return false;
    }
  }, []);

  useEffect(() => {
    if (token) call('admin_overview');
  }, [token, call]);

  if (!token) {
    return (
      <AdminLogin
        onToken={(t) => {
          setAdminToken(t);
          setToken(t);
          setError('');
        }}
        notice={error}
      />
    );
  }

  return (
    <main className="screen parent admin">
      <TopBar title="Espace admin" onBack={() => navigate('/')}>
        <button type="button" className="secondary-btn admin-logout" onClick={logout}>Déconnexion</button>
      </TopBar>
      {error && <p className="error card">{error}</p>}
      {!data ? (
        <p className="muted">Chargement…</p>
      ) : (
        <>
          <SignupSetting open={data.signupOpen} call={call} />
          <h3>Parents ({data.parents.length})</h3>
          {data.parents.length === 0 && <p className="muted">Aucun compte parent.</p>}
          {data.parents.map((p) => (
            <ParentCard key={p.id} parent={p} childrenList={data.children} parents={data.parents} call={call} />
          ))}
          <NewParent call={call} />
          <ChildrenOverview childrenList={data.children} parents={data.parents} />
        </>
      )}
    </main>
  );
}

function AdminLogin({ onToken, notice }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token } = await api('admin_login', { password, token: null });
      onToken(token);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="screen">
      <TopBar onBack={() => navigate('/')} />
      <form className="auth-card parent-auth" onSubmit={onSubmit}>
        <h2>Espace admin</h2>
        <p className="muted">Gestion des comptes parents et des inscriptions.</p>
        <label htmlFor="admin-password">Mot de passe admin</label>
        <PasswordInput id="admin-password" value={password} onChange={setPassword} autoComplete="current-password" />
        {(error || notice) && <p className="error">{error || notice}</p>}
        <button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Un instant…' : 'Se connecter'}</button>
      </form>
    </main>
  );
}

function SignupSetting({ open, call }) {
  const [busy, setBusy] = useState(false);
  return (
    <section className="card">
      <label className="toggle">
        <input
          type="checkbox"
          checked={open}
          disabled={busy}
          onChange={async (e) => {
            setBusy(true);
            await call('admin_settings', { signupOpen: e.target.checked });
            setBusy(false);
          }}
        />
        Autoriser la création de nouveaux comptes parent
      </label>
      <p className="hint">
        {open
          ? 'Tout le monde peut créer un compte parent depuis la page de connexion.'
          : 'Inscriptions fermées : seul l’admin peut créer des comptes parent (ci-dessous).'}
      </p>
    </section>
  );
}

function ParentCard({ parent, childrenList, parents, call }) {
  const [email, setEmail] = useState(parent.email);
  const [password, setPassword] = useState('');
  const [childToAdd, setChildToAdd] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState('');

  useEffect(() => setEmail(parent.email), [parent.email]);

  const run = async (action, params, message = '') => {
    setBusy(true);
    setSaved('');
    const ok = await call(action, { parentId: parent.id, ...params });
    setBusy(false);
    if (ok) setSaved(message);
    return ok;
  };

  const linked = childrenList.filter((c) => parent.childIds.includes(c.id));
  const others = childrenList.filter((c) => !parent.childIds.includes(c.id));
  const emailOf = (id) => parents.find((p) => p.id === id)?.email ?? '?';
  const changed = email.trim().toLowerCase() !== parent.email || password !== '';

  return (
    <section className="card">
      <div className="admin-head">
        <strong>{parent.email}</strong>
        <span className="muted small">créé le {new Date(parent.createdAt.replace(' ', 'T')).toLocaleDateString('fr-FR')}</span>
      </div>

      <h4>Enfants</h4>
      {linked.length === 0 && <p className="muted small">Aucun enfant associé.</p>}
      <ul className="parent-list">
        {linked.map((c) => {
          const coParents = c.parentIds.filter((id) => id !== parent.id);
          return (
            <li key={c.id}>
              <span>
                {c.firstName} <span className="muted small">({c.username})</span>
                {coParents.length > 0 && <span className="muted small"> · aussi avec {coParents.map(emailOf).join(', ')}</span>}
              </span>
              <button
                type="button"
                className="link-btn danger-text"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Retirer ${c.firstName} du compte ${parent.email} ?`)) run('admin_unlink', { childId: c.id });
                }}
              >
                Retirer
              </button>
            </li>
          );
        })}
      </ul>
      {others.length > 0 && (
        <form
          className="admin-row"
          onSubmit={async (e) => {
            e.preventDefault();
            if (childToAdd && (await run('admin_link', { childId: Number(childToAdd) }))) setChildToAdd('');
          }}
        >
          <select value={childToAdd} onChange={(e) => setChildToAdd(e.target.value)} aria-label="Enfant à associer">
            <option value="">Associer un enfant existant…</option>
            {others.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} ({c.username}){c.parentIds.length ? ' — ' + c.parentIds.map(emailOf).join(', ') : ''}
              </option>
            ))}
          </select>
          <button type="submit" className="secondary-btn" disabled={busy || !childToAdd}>Associer</button>
        </form>
      )}

      <h4>Identifiants</h4>
      <form
        className="admin-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const params = {
            email: email.trim().toLowerCase() !== parent.email ? email.trim() : '',
            password,
          };
          if (await run('admin_parent_update', params, password ? 'Enregistré. Le parent devra se reconnecter.' : 'Enregistré.')) setPassword('');
        }}
      >
        <label htmlFor={`email-${parent.id}`}>E-mail</label>
        <input id={`email-${parent.id}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label htmlFor={`pw-${parent.id}`}>Nouveau mot de passe</label>
        <PasswordInput id={`pw-${parent.id}`} value={password} onChange={setPassword} autoComplete="new-password" placeholder="Laisser vide pour ne pas changer" required={false} />
        <p className="hint">Au moins 8 caractères, des lettres et un chiffre.</p>
        {saved && <p className="ok-text">{saved}</p>}
        <div className="admin-row">
          <button type="submit" className="primary-btn" disabled={busy || !changed}>Enregistrer</button>
          <button
            type="button"
            className="danger-btn"
            disabled={busy}
            onClick={() => {
              const alone = linked.filter((c) => c.parentIds.length === 1).map((c) => c.firstName);
              const warn = alone.length ? `\n\nAttention : ${alone.join(', ')} n’a pas d’autre parent et sera aussi supprimé(e).` : '';
              if (window.confirm(`Supprimer le compte ${parent.email} ?${warn}`)) run('admin_parent_delete');
            }}
          >
            Supprimer le compte
          </button>
        </div>
      </form>
    </section>
  );
}

function NewParent({ call }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card admin-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        if (await call('admin_parent_create', { email: email.trim(), password })) {
          setEmail('');
          setPassword('');
        }
        setBusy(false);
      }}
    >
      <h3>Ajouter un parent</h3>
      <p className="hint">Pour donner accès au deuxième parent : crée son compte ici, puis associe-lui les enfants.</p>
      <label htmlFor="new-parent-email">E-mail</label>
      <input id="new-parent-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <label htmlFor="new-parent-password">Mot de passe</label>
      <PasswordInput id="new-parent-password" value={password} onChange={setPassword} autoComplete="new-password" />
      <p className="hint">Au moins 8 caractères, des lettres et un chiffre.</p>
      <button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Un instant…' : 'Créer le compte'}</button>
    </form>
  );
}

function ChildrenOverview({ childrenList, parents }) {
  if (!childrenList.length) return null;
  const emailOf = (id) => parents.find((p) => p.id === id)?.email ?? '?';
  return (
    <section className="card">
      <h3>Enfants ({childrenList.length})</h3>
      <ul className="parent-list">
        {childrenList.map((c) => (
          <li key={c.id}>
            <span>
              {c.firstName} <span className="muted small">({c.username})</span>
            </span>
            <span className="muted small">{c.parentIds.map(emailOf).join(' · ') || 'aucun parent'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
