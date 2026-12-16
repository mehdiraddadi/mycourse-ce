import { match } from '../lib/route.js';
import ExamPage from './Exam.jsx';
import { CoursePage, ModulePage, SubjectPage } from './screens.jsx';

// Couleur de chaque matière (cartes, bandeaux, boutons).
export const SUBJECT_COLORS = { francais: 'orange', maths: 'violet', monde: 'vert', anglais: 'bleu', emc: 'rose', arabe: 'jaune' };

export const isCatalogueRoute = (path) => /^\/(matiere|module|cours|examen)\//.test(path);

// Les pages du programme, communes à l'enfant et au parent (le parent choisit un enfant avec ?enfant=).
export default function Catalogue({ route, role }) {
  const childId = role === 'parent' && route.query.enfant ? Number(route.query.enfant) : undefined;
  const props = { role, childId, subjects: SUBJECT_COLORS };
  let p;
  if ((p = match('/matiere/:id', route.path))) return <SubjectPage key={route.path + childId} subjectId={p.id} {...props} />;
  if ((p = match('/module/:id', route.path))) return <ModulePage key={route.path + childId} moduleId={p.id} {...props} />;
  if ((p = match('/cours/:id', route.path))) return <CoursePage key={route.path} moduleId={p.id} {...props} />;
  if ((p = match('/examen/:id', route.path))) return <ExamPage key={route.path + childId} examId={Number(p.id)} {...props} />;
  return null;
}
