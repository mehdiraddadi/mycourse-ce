// Appels au serveur (server/api/index.php). Le jeton de connexion reste sur l'appareil.
const API_URL = './api/index.php';
const TOKEN_KEY = 'premier-envol-token';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Stockage indisponible : il faudra se reconnecter à chaque ouverture.
  }
}

export async function api(action, params = {}) {
  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, token: getToken(), ...params }),
    });
  } catch {
    throw new ApiError('Pas de connexion internet. Vérifie le Wi-Fi et réessaie.', 0);
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    // Réponse vide ou non JSON.
  }
  if (!res.ok) {
    if (res.status === 401 && action === 'me') setToken(null);
    throw new ApiError(data.error || 'Le serveur ne répond pas correctement. Réessaie dans un moment.', res.status);
  }
  return data;
}
