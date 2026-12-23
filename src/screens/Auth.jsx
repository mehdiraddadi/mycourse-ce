import { useEffect, useRef, useState } from 'react';
import Piou from '../components/Piou.jsx';
import { api } from '../lib/api.js';
import { TopBar } from './Lessons.jsx';

export function Welcome({ onChild, onParent }) {
  return (
    <main className="screen welcome">
      <div className="welcome-main">
        <Piou size={150} mood="cheer" />
        <h1>Piou</h1>
        <p className="muted">Réviser l'école en s’amusant</p>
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
      </div>
      <VideoFrame />
    </main>
  );
}

// Vidéo de présentation, en cadre comme sur YouTube : image + gros bouton lecture.
// Rien n'est téléchargé avant le clic ; ensuite elle se lit dans le cadre (plein écran possible).
// Si la vidéo change : augmenter ?v= (sinon les navigateurs gardent l’ancienne) et corriger la durée.
function VideoFrame() {
  const [playing, setPlaying] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    // Lancée juste après le clic : le navigateur autorise la lecture avec le son.
    // S'il refuse quand même, les commandes de la vidéo permettent de la lancer.
    if (playing) ref.current?.play().catch(() => {});
  }, [playing]);
  return (
    <div className="video-card">
      {playing ? (
        <video ref={ref} src="./piou-video.mp4?v=2" poster="./piou-video.jpg?v=2" controls playsInline preload="none" />
      ) : (
        <button type="button" className="video-cover" onClick={() => setPlaying(true)} aria-label="Lire la vidéo de présentation de Piou (2 min 13)">
          <img src="./piou-video.jpg?v=2" alt="" />
          <span className="video-title">Découvrir Piou en vidéo</span>
          <span className="video-play" aria-hidden="true">
            <svg viewBox="0 0 68 48" width="68" height="48">
              <path className="video-play-bg" d="M66.5 7.7c-.8-2.9-3-5.2-5.9-6C55.3.3 34 .3 34 .3s-21.3 0-26.6 1.4c-2.9.8-5.1 3.1-5.9 6C.1 13 .1 24 .1 24s0 11 1.4 16.3c.8 2.9 3 5.2 5.9 6 5.3 1.4 26.6 1.4 26.6 1.4s21.3 0 26.6-1.4c2.9-.8 5.1-3.1 5.9-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3z" />
              <path d="M27 14v20l18-10z" fill="#fff" />
            </svg>
          </span>
          <span className="video-duration">2:13</span>
        </button>
      )}
    </div>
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

  if (mode === 'forgot') return <ForgotPassword initialEmail={email} onToken={onToken} onBack={() => setMode('login')} />;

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
        {!signup && (
          <button type="button" className="link-btn" onClick={() => { setMode('forgot'); setError(''); }}>Mot de passe oublié ?</button>
        )}
      </form>
    </main>
  );
}

// Deux étapes : recevoir un code par e-mail, puis le taper avec le nouveau mot de passe.
function ForgotPassword({ initialEmail, onToken, onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sending, setSending] = useState(false);
  const { busy, error, setError, submit } = useSubmit(onToken);

  async function onSubmit(e) {
    e.preventDefault();
    if (sent) {
      submit('password_reset', { email: email.trim(), code: code.replace(/\s/g, ''), password });
      return;
    }
    setSending(true);
    setError('');
    try {
      await api('password_forgot', { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err.message);
    }
    setSending(false);
  }

  return (
    <main className="screen">
      <TopBar onBack={onBack} />
      <form className="auth-card parent-auth" onSubmit={onSubmit}>
        <h2>Mot de passe oublié</h2>
        {sent ? (
          <>
            <p className="muted">Si un compte existe pour {email.trim()}, un code vient d’être envoyé. Il est valable 15 minutes. Regarde aussi dans les spams.</p>
            <label htmlFor="reset-code">Code à 6 chiffres</label>
            <input id="reset-code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required />
            <label htmlFor="reset-password">Nouveau mot de passe</label>
            <PasswordInput id="reset-password" value={password} onChange={setPassword} autoComplete="new-password" />
            <p className="hint">Au moins 8 caractères, des lettres et un chiffre.</p>
          </>
        ) : (
          <>
            <p className="muted">Nous t’envoyons un code par e-mail pour choisir un nouveau mot de passe.</p>
            <label htmlFor="reset-email">E-mail</label>
            <input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </>
        )}
        {error && <p className="error">{error}</p>}
        <button type="submit" className="primary-btn" disabled={busy || sending}>
          {busy || sending ? 'Un instant…' : sent ? 'Changer mon mot de passe' : 'Recevoir un code'}
        </button>
        {sent && (
          <button type="button" className="link-btn" onClick={() => { setSent(false); setCode(''); setError(''); }}>Demander un nouveau code</button>
        )}
      </form>
    </main>
  );
}
