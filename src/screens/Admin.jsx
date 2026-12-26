import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { navigate } from '../lib/route.js';
import { PasswordInput } from './Auth.jsx';
import { TopBar } from './Lessons.jsx';
import ProgrammeAdmin from './AdminProgramme.jsx';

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
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('comptes');
  // Recherche, filtre, tri et page du tableau : gardés quand on ouvre puis referme une fiche.
  const [list, setList] = useState({ q: '', status: 'all', sort: 'created-desc', page: 1, size: 10 });

  const logout = useCallback(() => {
    adminApi('logout').catch(() => {});
    setAdminToken(null);
    setToken(null);
    setData(null);
  }, []);

  // Une action admin : ce que répond le serveur, ou null après une erreur (affichée en haut).
  const request = useCallback(async (action, params) => {
    try {
      const next = await adminApi(action, params);
      setError('');
      return next;
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        setAdminToken(null);
        setToken(null);
      }
      setError(e.message);
      return null;
    }
  }, []);

  // Les actions sur les comptes et les réglages renvoient l'état complet à jour.
  const call = useCallback(async (action, params) => {
    const next = await request(action, params);
    if (next) setData(next);
    return next !== null;
  }, [request]);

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
      <div className="c-chips" role="tablist">
        {[['comptes', '👪 Comptes'], ['programme', '📚 Programme']].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`c-chip ${tab === id ? 'on' : ''}`} onClick={() => { setError(''); setTab(id); }}>{label}</button>
        ))}
      </div>
      {error && <p className="error card admin-error" role="alert">{error}</p>}
      {tab === 'programme' ? (
        <ProgrammeAdmin request={request} />
      ) : !data ? (
        <p className="muted">Chargement…</p>
      ) : (
        <AdminContent data={data} call={call} list={list} setList={setList} selectedId={selectedId} setSelectedId={setSelectedId} />
      )}
    </main>
  );
}

function AdminContent({ data, call, list, setList, selectedId, setSelectedId }) {
  const [adding, setAdding] = useState(false);
  // Si le parent ouvert vient d'être supprimé, on revient au tableau.
  const selected = data.parents.find((p) => p.id === selectedId);
  if (selected) {
    return (
      <>
        <button type="button" className="secondary-btn small-btn admin-back" onClick={() => setSelectedId(null)}>← Tous les parents</button>
        <ParentCard key={selected.id} parent={selected} childrenList={data.children} parents={data.parents} call={call} />
      </>
    );
  }
  return (
    <>
      <div className="admin-settings">
        <SignupSetting open={data.signupOpen} call={call} />
        <TrialSetting days={data.trialDays} call={call} />
        <LimitsSetting exams={data.trialExams} weeks={data.trialWeeks} call={call} />
      </div>
      <ParentsTable data={data} call={call} list={list} setList={setList} onOpen={setSelectedId} onAdd={() => setAdding((a) => !a)} adding={adding} />
      {adding && <NewParent call={call} onCreated={() => setAdding(false)} />}
      <ChildrenOverview childrenList={data.children} parents={data.parents} />
    </>
  );
}

// ---------- Tableau des parents ----------

const STATUS_LABELS = { all: 'Tous', trial: 'En essai', expired: 'Accès terminé', unlimited: 'Sans limite' };
const SORTS = {
  'created-desc': 'Inscription la plus récente',
  'created-asc': 'Inscription la plus ancienne',
  'email-asc': 'E-mail (A → Z)',
  'access-asc': 'Fin d’accès la plus proche',
};
const PAGE_SIZES = [10, 25, 50];

const accessStatus = (a) => (a.unlimited ? 'unlimited' : a.expired ? 'expired' : 'trial');
const daysLeft = (a) => Math.ceil(a.secondsLeft / 86400);
const fmtDate = (sqlDate) => new Date(sqlDate.replace(' ', 'T')).toLocaleDateString('fr-FR');

function AccessBadge({ access }) {
  const status = accessStatus(access);
  if (status === 'unlimited') return <span className="badge-access ok">Sans limite</span>;
  if (status === 'expired') return <span className="badge-access ko">Terminé</span>;
  const d = daysLeft(access);
  return <span className={`badge-access ${d <= 2 ? 'warn' : 'trial'}`}>Essai · {d <= 1 ? '< 1 j' : `${d} j`}</span>;
}

function ParentsTable({ data, call, list, setList, onOpen, onAdd, adding }) {
  const [busyId, setBusyId] = useState(null);
  const set = (patch) => setList((l) => ({ ...l, page: 1, ...patch }));
  const childName = Object.fromEntries(data.children.map((c) => [c.id, c.firstName]));

  const counts = { all: data.parents.length, trial: 0, expired: 0, unlimited: 0 };
  data.parents.forEach((p) => { counts[accessStatus(p.access)] += 1; });

  const q = list.q.trim().toLowerCase();
  const filtered = data.parents.filter((p) => {
    if (list.status !== 'all' && accessStatus(p.access) !== list.status) return false;
    if (!q) return true;
    return p.email.includes(q) || p.childIds.some((id) => (childName[id] ?? '').toLowerCase().includes(q));
  });
  const endOf = (p) => (p.access.unlimited ? Infinity : p.access.secondsLeft);
  filtered.sort((a, b) => {
    switch (list.sort) {
      case 'created-asc': return a.createdAt.localeCompare(b.createdAt) || a.id - b.id;
      case 'email-asc': return a.email.localeCompare(b.email);
      case 'access-asc': return endOf(a) - endOf(b) || a.email.localeCompare(b.email);
      default: return b.createdAt.localeCompare(a.createdAt) || b.id - a.id;
    }
  });

  const pages = Math.max(1, Math.ceil(filtered.length / list.size));
  const page = Math.min(list.page, pages);
  const start = (page - 1) * list.size;
  const rows = filtered.slice(start, start + list.size);

  const quick = async (e, parent, mode) => {
    e.stopPropagation();
    setBusyId(parent.id);
    await call('admin_parent_access', { parentId: parent.id, mode });
    setBusyId(null);
  };

  return (
    <section className="card admin-table-card">
      <div className="admin-head">
        <h3>Parents</h3>
        <button type="button" className="primary-btn small-btn" onClick={onAdd}>{adding ? 'Fermer' : '+ Ajouter un parent'}</button>
      </div>

      <div className="admin-filters" role="group" aria-label="Filtrer par accès">
        {Object.keys(STATUS_LABELS).map((k) => (
          <button key={k} type="button" className={`admin-chip${list.status === k ? ' on' : ''}`} onClick={() => set({ status: k })}>
            {STATUS_LABELS[k]} <b>{counts[k]}</b>
          </button>
        ))}
      </div>

      <div className="admin-toolbar">
        <input type="search" placeholder="Rechercher un e-mail ou un enfant…" value={list.q} onChange={(e) => set({ q: e.target.value })} aria-label="Rechercher" />
        <select value={list.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Trier">
          {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="muted">{data.parents.length === 0 ? 'Aucun compte parent.' : 'Aucun parent ne correspond.'}</p>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>E-mail</th>
                <th>Inscrit le</th>
                <th>Accès</th>
                <th>Enfants</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const kids = p.childIds.map((id) => childName[id]).filter(Boolean);
                const busy = busyId === p.id;
                return (
                  <tr key={p.id} onClick={() => onOpen(p.id)}>
                    <td className="admin-email">{p.email}</td>
                    <td>{fmtDate(p.createdAt)}</td>
                    <td><AccessBadge access={p.access} /></td>
                    <td className="admin-kids" title={kids.join(', ')}>{kids.length ? kids.join(', ') : <span className="muted">—</span>}</td>
                    <td className="admin-actions">
                      {!p.access.unlimited && (
                        <>
                          <button type="button" className="mini-btn" disabled={busy} onClick={(e) => quick(e, p, 'extend')} title="Prolonger de 7 jours">+7 j</button>
                          <button type="button" className="mini-btn" disabled={busy} onClick={(e) => quick(e, p, 'unlimited')} title="Accès sans limite">∞</button>
                        </>
                      )}
                      <button type="button" className="mini-btn strong" onClick={(e) => { e.stopPropagation(); onOpen(p.id); }}>Gérer</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="admin-pager">
          <span className="muted small">{start + 1}–{start + rows.length} sur {filtered.length}</span>
          <div className="admin-row">
            <button type="button" className="mini-btn" disabled={page <= 1} onClick={() => setList((l) => ({ ...l, page: page - 1 }))} aria-label="Page précédente">‹</button>
            <span className="small">Page {page} / {pages}</span>
            <button type="button" className="mini-btn" disabled={page >= pages} onClick={() => setList((l) => ({ ...l, page: page + 1 }))} aria-label="Page suivante">›</button>
            <select value={list.size} onChange={(e) => set({ size: Number(e.target.value) })} aria-label="Lignes par page">
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} par page</option>)}
            </select>
          </div>
        </div>
      )}
    </section>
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

function TrialSetting({ days, call }) {
  const [value, setValue] = useState(String(days));
  const [busy, setBusy] = useState(false);
  useEffect(() => setValue(String(days)), [days]);
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 1 && n <= 365;
  return (
    <form
      className="card admin-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        await call('admin_settings', { trialDays: n });
        setBusy(false);
      }}
    >
      <label htmlFor="trial-days">Durée de l’essai gratuit (jours)</label>
      <div className="admin-row">
        <input id="trial-days" type="number" min="1" max="365" value={value} onChange={(e) => setValue(e.target.value)} />
        <button type="submit" className="secondary-btn" disabled={busy || !valid || n === days}>Enregistrer</button>
      </div>
      <p className="hint">Pour les nouveaux comptes parent. Les comptes existants gardent leur date : change-la sur chaque compte ci-dessous.</p>
    </form>
  );
}

// L'IA est payée par la clé du site : ces limites ne concernent que les comptes en essai.
function LimitsSetting({ exams, weeks, call }) {
  const [e1, setExams] = useState(String(exams));
  const [w1, setWeeks] = useState(String(weeks));
  const [busy, setBusy] = useState(false);
  useEffect(() => { setExams(String(exams)); setWeeks(String(weeks)); }, [exams, weeks]);
  const ok = (v) => v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100;
  const changed = Number(e1) !== exams || Number(w1) !== weeks;
  return (
    <form
      className="card admin-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        await call('admin_settings', { trialExams: Number(e1), trialWeeks: Number(w1) });
        setBusy(false);
      }}
    >
      <label htmlFor="trial-exams">Essai gratuit : examens par jour</label>
      <input id="trial-exams" type="number" min="0" max="100" value={e1} onChange={(e) => setExams(e.target.value)} />
      <label htmlFor="trial-weeks">Essai gratuit : semaines de révision en tout</label>
      <div className="admin-row">
        <input id="trial-weeks" type="number" min="0" max="100" value={w1} onChange={(e) => setWeeks(e.target.value)} />
        <button type="submit" className="secondary-btn" disabled={busy || !ok(e1) || !ok(w1) || !changed}>Enregistrer</button>
      </div>
      <p className="hint">Par compte parent, tous enfants compris. Les comptes « Sans limite » ne sont pas concernés.</p>
    </form>
  );
}

// « sans limite », « essai jusqu'au … » ou « expiré le … ».
function accessLabel(access) {
  if (access.unlimited) return 'Sans limite';
  const end = new Date(Date.now() + access.secondsLeft * 1000).toLocaleDateString('fr-FR');
  if (access.expired) return 'Accès terminé';
  return `Accès jusqu’au ${end}`;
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
        <span className="muted small">créé le {fmtDate(parent.createdAt)}</span>
      </div>

      <h4>Accès</h4>
      <p className={parent.access.expired ? 'error' : 'muted small'}>{accessLabel(parent.access)}</p>
      <p className="muted small">Créés par l’IA : {parent.usage.exams} examen{parent.usage.exams > 1 ? 's' : ''} aujourd’hui, {parent.usage.weeks} semaine{parent.usage.weeks > 1 ? 's' : ''} en tout.</p>
      <div className="admin-row">
        {!parent.access.unlimited && (
          <button type="button" className="secondary-btn" disabled={busy} onClick={() => run('admin_parent_access', { mode: 'unlimited' }, 'Compte sans limite.')}>Sans limite</button>
        )}
        <button type="button" className="secondary-btn" disabled={busy} onClick={() => run('admin_parent_access', { mode: 'extend' }, 'Accès prolongé de 7 jours.')}>+7 jours</button>
        <button type="button" className="secondary-btn" disabled={busy} onClick={() => run('admin_parent_access', { mode: 'trial' }, 'Essai gratuit remis à zéro.')}>Remettre l’essai</button>
        {!parent.access.expired && (
          <button
            type="button"
            className="link-btn danger-text"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Couper l’accès de ${parent.email} maintenant ? Ses données sont gardées.`)) run('admin_parent_access', { mode: 'end' }, 'Accès coupé.');
            }}
          >
            Couper l’accès
          </button>
        )}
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

function NewParent({ call, onCreated }) {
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
          onCreated?.();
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
