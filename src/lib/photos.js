// Prépare les photos des fiches avant l'envoi : remises à l'endroit (EXIF), réduites
// à 1568 px au plus (taille conseillée pour Claude) et compressées en JPEG.
const MAX_SIDE = 1568;

export async function preparePhoto(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return { preview: dataUrl, mediaType: 'image/jpeg', data: dataUrl.split(',')[1] };
}

const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Prochain vendredi (jour habituel de l'évaluation), au format AAAA-MM-JJ.
export function nextFriday(from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7));
  return isoDay(d);
}

// Même règle que le serveur : la prochaine évaluation, sinon la dernière passée.
export function currentWeekRecord(weeks) {
  if (!weeks?.length) return null;
  const today = isoDay(new Date());
  const upcoming = weeks.filter((w) => w.evaluationDate >= today).sort((a, b) => a.evaluationDate.localeCompare(b.evaluationDate));
  return upcoming[0] ?? weeks[0];
}
