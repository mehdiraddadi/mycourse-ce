import { useEffect, useState } from 'react';
import Piou from '../components/Piou.jsx';
import { api } from '../lib/api.js';
import { TopBar } from './Lessons.jsx';

export function Welcome({ onChild, onParent }) {
  return (
    <main className="screen welcome">
      <Piou size={150} mood="cheer" />
      <h1>Premier Envol</h1>
      <p className="muted">Réviser le CE1 avec Piou</p>
      <div className="welcome-actions">
        <button type="button" className="role-btn child" onClick={onChild}>
          <span aria-hidden="true">🧒</span>
          Je suis un enfant
        </button>
        <button type="button" className="role-btn parent" onClick={onParent}>
          <span aria-hidden="true">👨‍👩‍👧</span>
          Je suis un parent
        </button>
      </div>
    </main>
  );
}

function useSubmit(onToken) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(action, params) {
    setBusy(true);
    setError('');
    try {
      const { token } = await api(action, params);
      onToken(token);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return { busy, error, setError, submit };
}

export function PasswordInput({ value, onChange, autoComplete, placeholder, id, required = true }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="password-field">
      <input
        id={id}
        type={shown ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={placeholder}
        required={required}
      />
      <button type="button" className="eye-btn" onClick={() => setShown(!shown)} aria-label={shown ? 'Cacher le mot de passe' : 'Afficher le mot de passe'}>
        {shown ? '🙈' : '👁️'}
      </button>
    </div>
  );
}

export function ChildLogin({ onToken, onBack }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, submit } = useSubmit(onToken);

  return (
    <main className="screen">
      <TopBar onBack={onBack} />
      <form
        className="auth-card"
        onSubmit={(e) => {
          e.preventDefault();
          submit('child_login', { username: username.trim().toLowerCase(), password });
        }}
      >
        <Piou size={90} mood="happy" />
        <h2>Coucou ! Connecte-toi</h2>
        <p className="muted">Ton identifiant et ton mot de passe te sont donnés par ton parent.</p>
        <label htmlFor="child-username">Identifiant</label>
        <input
          id="child-username"
          className="big-input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          required
        />
        <label htmlFor="child-password">Mot de passe</label>
        <PasswordInput id="child-password" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Connexion…' : 'C’est parti !'}</button>
      </form>
    </main>
  );
}

export function ParentLogin({ onToken, onBack }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const { busy, error, setError, submit } = useSubmit(onToken);
  // L'admin peut fermer les inscriptions : l'onglet « Créer un compte » disparaît alors.
  const [signupOpen, setSignupOpen] = useState(false);
  useEffect(() => {
    api('signup_status').then((r) => setSignupOpen(Boolean(r.signupOpen))).catch(() => {});
  }, []);
  const signup = signupOpen && mode === 'signup';

  function onSubmit(e) {
    e.preventDefault();
    if (signup && password !== confirm) {
      setError('Les deux mots de passe ne sont pas identiques.');
      return;
    }
    submit(signup ? 'parent_signup' : 'parent_login', { email: email.trim(), password });
  }

  return (
    <main className="screen">
      <TopBar onBack={onBack} />
      <form className="auth-card parent-auth" onSubmit={onSubmit}>
        <h2>{signup ? 'Créer un compte parent' : 'Espace parent'}</h2>
        <p className="muted">Suis les progrès et crée les comptes de tes enfants.</p>
        {signupOpen && (
          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={!signup} className={!signup ? 'on' : ''} onClick={() => { setMode('login'); setError(''); }}>Se connecter</button>
            <button type="button" role="tab" aria-selected={signup} className={signup ? 'on' : ''} onClick={() => { setMode('signup'); setError(''); }}>Créer un compte</button>
          </div>
        )}
        <label htmlFor="parent-email">E-mail</label>
        <input id="parent-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <label htmlFor="parent-password">Mot de passe</label>
        <PasswordInput id="parent-password" value={password} onChange={setPassword} autoComplete={signup ? 'new-password' : 'current-password'} />
        {signup && (
          <>
            <p className="hint">Au moins 8 caractères, des lettres et un chiffre.</p>
            <label htmlFor="parent-confirm">Confirme le mot de passe</label>
            <PasswordInput id="parent-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          </>
        )}
        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary-btn" disabled={busy}>
          {busy ? 'Un instant…' : signup ? 'Créer mon compte' : 'Se connecter'}
        </button>
      </form>
    </main>
  );
}
