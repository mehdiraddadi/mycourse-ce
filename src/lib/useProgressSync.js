import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { DEFAULT_SETTINGS, loadLocal, normalizeProgress, saveLocal } from './storage.js';

// Point de départ : la copie de la tablette si elle contient des résultats pas encore envoyés
// (et que le serveur n'a pas changé entre-temps), sinon la version du serveur.
function initialState(child) {
  const local = loadLocal(child.id);
  const serverVersion = child.progressUpdatedAt ?? 0;
  if (local && (child.progress === undefined || (local.dirty && local.version === serverVersion))) {
    return { ...local, progress: normalizeProgress(local.progress) };
  }
  return { progress: normalizeProgress(child.progress), version: serverVersion, dirty: false };
}

// Progression de l'enfant, gardée sur la tablette et envoyée au serveur dès que possible.
// Commun au parcours CE1 (ChildApp) et aux parcours grande section et CP (GsApp).
// onMe(me) reçoit la réponse de « me » à chaque retour sur l'appli (semaines, réglages…).
export function useProgressSync(child, { onExpired, onMe } = {}) {
  const [init] = useState(() => initialState(child));
  const [progress, setProgress] = useState(init.progress);
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS, ...child.settings });
  const [offline, setOffline] = useState(false);
  const latest = useRef(init.progress);
  const sync = useRef({ version: init.version, dirty: init.dirty, rev: 0, inFlight: false });
  const onMeRef = useRef(onMe);
  onMeRef.current = onMe;

  const keepLocal = useCallback(() => {
    const { version, dirty } = sync.current;
    saveLocal(child.id, { progress: latest.current, version, dirty });
  }, [child.id]);

  const adopt = useCallback((next) => {
    latest.current = next;
    setProgress(next);
  }, []);

  // Envoie la progression au serveur. En cas de coupure, on réessaie plus tard.
  const push = useCallback(async () => {
    const s = sync.current;
    if (s.inFlight || !s.dirty) return;
    s.inFlight = true;
    const rev = s.rev;
    let ok = false;
    try {
      const res = await api('progress_save', { progress: latest.current, baseVersion: s.version });
      s.version = res.version;
      if (res.conflict) {
        // Le parent a remis à zéro (ou un autre appareil a joué) : on prend la version du serveur.
        s.dirty = false;
        s.rev += 1;
        adopt(normalizeProgress(res.progress));
      } else if (s.rev === rev) {
        s.dirty = false;
      }
      ok = true;
      setOffline(false);
    } catch (e) {
      if (e.status === 401) onExpired?.();
      else setOffline(true);
    } finally {
      s.inFlight = false;
      keepLocal();
    }
    if (ok && s.dirty) push();
  }, [adopt, keepLocal, onExpired]);

  // Au retour sur l'appli : envoyer ce qui manque et récupérer les changements du parent.
  const refresh = useCallback(async () => {
    await push();
    if (sync.current.dirty) return;
    try {
      const me = await api('me');
      if (me.role !== 'child') return;
      setSettings({ ...DEFAULT_SETTINGS, ...me.child.settings });
      onMeRef.current?.(me);
      const serverVersion = me.child.progressUpdatedAt ?? 0;
      if (serverVersion !== sync.current.version && !sync.current.dirty) {
        sync.current.version = serverVersion;
        adopt(normalizeProgress(me.child.progress));
        keepLocal();
      }
      setOffline(false);
    } catch (e) {
      if (e.status === 401) onExpired?.();
    }
  }, [push, adopt, keepLocal, onExpired]);

  useEffect(() => {
    keepLocal();
    push();
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    window.addEventListener('online', push);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', push);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [keepLocal, push, refresh]);

  // Modifie la progression (fn reçoit la progression complète et renvoie la nouvelle).
  const update = useCallback((fn) => {
    adopt(fn(latest.current));
    sync.current.dirty = true;
    sync.current.rev += 1;
    keepLocal();
    push();
  }, [adopt, keepLocal, push]);

  // Avant la déconnexion : dernier envoi. Renvoie true s'il reste des résultats non envoyés.
  const flush = useCallback(async () => {
    await push();
    return sync.current.dirty;
  }, [push]);

  return { progress, latest, settings, offline, update, flush };
}
