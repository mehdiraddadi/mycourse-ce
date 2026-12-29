import { useEffect, useState } from 'react';

// Admin : les matières et les modules du CE1, CE2, CM1 et CM2. Le serveur (programme_admin.php) garde seulement les changements
// et renvoie toute la classe après chaque action.
const TITLE_MAX = 80;
const PROMPT_MIN = 20;
const PROMPT_MAX = 1500;

export default function ProgrammeAdmin({ request }) {
  const [cls, setCls] = useState('ce1');
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [editing, setEditing] = useState(null); // « genre:identifiant » de la fiche ouverte

  useEffect(() => {
    let current = true;
    setData(null);
    setOpenId(null);
    setEditing(null);
    request('admin_programme', { class: cls }).then((d) => current && d && setData(d));
    return () => {
      current = false;
    };
  }, [cls, request]);

  async function run(action, params) {
    setBusy(true);
    const next = await request(action, { class: cls, ...params });
    if (next) setData(next);
    setBusy(false);
    return next !== null;
  }

  const shared = { busy, run, editing, setEditing };
  return (
    <>
      <section className="card">
        <p className="hint">Les changements valent tout de suite pour toutes les familles qui ont un enfant dans cette classe. Masquer ne supprime rien : les examens et les notes sont gardés.</p>
        <div className="c-chips" role="radiogroup" aria-label="Classe">
          {(data?.classes ?? [{ id: 'ce1', name: 'CE1' }, { id: 'ce2', name: 'CE2' }, { id: 'cm1', name: 'CM1' }, { id: 'cm2', name: 'CM2' }]).map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={cls === c.id} className={`c-chip ${cls === c.id ? 'on' : ''}`} disabled={busy} onClick={() => setCls(c.id)}>{c.name}</button>
          ))}
        </div>
        {data?.moved && <button type="button" className="mini-btn" disabled={busy} onClick={() => run('admin_programme_order')}>↺ Matières dans l’ordre d’origine</button>}
      </section>
      {!data && <p className="muted">Chargement…</p>}
      {data?.subjects.map((s, i) => (
        <Item key={s.id} kind="subject" item={s} first={i === 0} last={i === data.subjects.length - 1} open={openId === s.id} onOpen={() => setOpenId(openId === s.id ? null : s.id)} {...shared}>
          {openId === s.id && <Modules subject={s} {...shared} />}
        </Item>
      ))}
    </>
  );
}

function Modules({ subject, ...shared }) {
  const groups = subject.groups.map((name) => ({ name, modules: subject.modules.filter((m) => m.group === name) })).filter((g) => g.modules.length);
  return (
    <div className="prog-modules">
      {subject.hidden && <p className="hint">Matière masquée : aucun de ses modules n’est visible.</p>}
      {subject.moved && <button type="button" className="mini-btn" disabled={shared.busy} onClick={() => shared.run('admin_programme_order', { subjectId: subject.id })}>↺ Modules dans l’ordre d’origine</button>}
      {groups.map((g) => (
        <div key={g.name}>
          <h4>{g.name}</h4>
          {g.modules.map((m, i) => <Item key={m.id} kind="module" item={m} first={i === 0} last={i === g.modules.length - 1} {...shared} />)}
        </div>
      ))}
    </div>
  );
}

function subjectInfo(s) {
  const hidden = s.modules.filter((m) => m.hidden).length;
  return `${s.modules.length} modules${hidden ? `, dont ${hidden} masqué${hidden > 1 ? 's' : ''}` : ''}`;
}

function Item({ kind, item, first, last, open, onOpen, busy, run, editing, setEditing, children }) {
  const target = { kind, id: item.id };
  const key = `${kind}:${item.id}`;
  const isEditing = editing === key;
  const name = (
    <>
      <span className="emoji" aria-hidden="true">{item.emoji}</span>
      <span>
        <strong>{item.title}</strong>
        {kind === 'subject' ? <small>{subjectInfo(item)}</small> : item.exams > 0 && <small>{item.exams} examen{item.exams > 1 ? 's' : ''}</small>}
      </span>
    </>
  );
  return (
    <div className={`prog-item ${item.hidden ? 'hidden' : ''}`} data-id={key}>
      <div className="prog-head">
        {onOpen ? (
          <button type="button" className="prog-name" aria-expanded={open} onClick={onOpen}>{name}<span aria-hidden="true">{open ? '▾' : '▸'}</span></button>
        ) : (
          <div className="prog-name">{name}</div>
        )}
        <div className="prog-badges">
          {item.hidden && <span className="badge new">Masqué{kind === 'subject' ? 'e' : ''}</span>}
          {item.edited && <span className="badge mid">Modifié{kind === 'subject' ? 'e' : ''}</span>}
          {item.course === 'outdated' && <span className="badge ko">Cours à refaire ?</span>}
        </div>
        <div className="prog-tools">
          <button type="button" className="mini-btn" disabled={busy || first} aria-label={`Monter ${item.title}`} onClick={() => run('admin_programme_move', { ...target, step: -1 })}>↑</button>
          <button type="button" className="mini-btn" disabled={busy || last} aria-label={`Descendre ${item.title}`} onClick={() => run('admin_programme_move', { ...target, step: 1 })}>↓</button>
          <button type="button" className="mini-btn" disabled={busy} onClick={() => run('admin_programme_hide', { ...target, hidden: !item.hidden })}>{item.hidden ? 'Afficher' : 'Masquer'}</button>
          <button type="button" className="mini-btn strong" disabled={busy} aria-expanded={isEditing} onClick={() => setEditing(isEditing ? null : key)}>{isEditing ? 'Fermer' : 'Modifier'}</button>
        </div>
      </div>
      {isEditing && (
        <EditForm
          // Après « Revenir à l'original », la fiche repart des valeurs du serveur.
          key={`${item.title}|${item.emoji}|${item.description}`}
          kind={kind}
          item={item}
          busy={busy}
          run={(action, params) => run(action, { ...target, ...params })}
        />
      )}
      {children}
    </div>
  );
}

function EditForm({ kind, item, busy, run }) {
  const [title, setTitle] = useState(item.title);
  const [emoji, setEmoji] = useState(item.emoji);
  const [description, setDescription] = useState(item.description ?? '');
  const isModule = kind === 'module';
  const changed = title.trim() !== item.title || emoji.trim() !== item.emoji || (isModule && description.trim() !== item.description);
  const valid = title.trim() && emoji.trim() && (!isModule || description.trim().length >= PROMPT_MIN);
  const id = `prog-${item.id}`;
  return (
    <form
      className="prog-edit"
      onSubmit={(e) => {
        e.preventDefault();
        run('admin_programme_save', { title: title.trim(), emoji: emoji.trim(), ...(isModule ? { description: description.trim() } : {}) });
      }}
    >
      <label htmlFor={`${id}-title`}>Titre</label>
      <input id={`${id}-title`} value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} />
      <label htmlFor={`${id}-emoji`}>Emoji</label>
      <input id={`${id}-emoji`} className="emoji-input" value={emoji} maxLength={12} onChange={(e) => setEmoji(e.target.value)} />
      {isModule && (
        <>
          <label htmlFor={`${id}-text`}>Consigne pour l’IA : ce que le cours et les examens doivent couvrir (les parents la voient aussi)</label>
          <textarea id={`${id}-text`} rows={5} value={description} maxLength={PROMPT_MAX} onChange={(e) => setDescription(e.target.value)} />
        </>
      )}
      <div className="admin-row">
        <button type="submit" className="mini-btn strong" disabled={busy || !changed || !valid}>Enregistrer</button>
        {item.edited && <button type="button" className="mini-btn" disabled={busy} onClick={() => run('admin_programme_restore')}>↺ Revenir à l’original</button>}
      </div>
      {isModule && <CourseBox item={item} busy={busy} unsaved={changed} run={run} />}
    </form>
  );
}

// Refaire un cours utilise l'IA : jamais automatique, et toujours confirmé.
function CourseBox({ item, busy, unsaved, run }) {
  const [asking, setAsking] = useState(false);
  const [working, setWorking] = useState(false);
  const [done, setDone] = useState(false);
  if (item.course === 'none') return <p className="hint">Le cours n’est pas encore écrit : l’IA le fera avec cette consigne quand une famille l’ouvrira.</p>;

  async function redo() {
    setAsking(false);
    setWorking(true);
    setDone(await run('admin_course_redo'));
    setWorking(false);
  }

  return (
    <div>
      <p className="hint">
        {item.course === 'outdated'
          ? 'Le titre ou la consigne a changé depuis que le cours a été écrit. Les nouveaux examens suivent la nouvelle consigne, mais s’appuient encore sur l’ancien cours.'
          : 'Le cours est écrit, le même pour toutes les familles.'}
      </p>
      {working ? (
        <p className="muted" role="status">⏳ L’IA écrit le nouveau cours (1 à 3 minutes). Garde cette page ouverte.</p>
      ) : asking ? (
        <div className="confirm-box">
          <p>Refaire le cours « {item.title} » ? Il remplacera l’ancien pour toutes les familles et utilisera l’IA (payant). Les examens déjà passés ne changent pas.</p>
          <div className="modal-actions">
            <button type="button" className="mini-btn strong" disabled={busy} onClick={redo}>Oui, refaire le cours</button>
            <button type="button" className="mini-btn" onClick={() => setAsking(false)}>Annuler</button>
          </div>
        </div>
      ) : (
        <button type="button" className="mini-btn" disabled={busy || unsaved} onClick={() => setAsking(true)}>🔄 Refaire le cours</button>
      )}
      {unsaved && !working && <p className="hint">Enregistre d’abord tes changements.</p>}
      {done && !working && <p className="hint" role="status">✅ Nouveau cours enregistré.</p>}
    </div>
  );
}
