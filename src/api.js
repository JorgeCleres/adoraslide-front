import axios from 'axios';

// Em desenvolvimento, o Vite proxy cuida de /api e /uploads.
// Em produção, usamos a URL completa do backend.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || ''
});

export default api;
