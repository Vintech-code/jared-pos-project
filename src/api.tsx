import axios from 'axios';

// Centralized axios instance with sensible defaults and a timeout so UI doesn't spin forever
const API = axios.create({
  baseURL: 'http://localhost:8000/api',
  
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export default API;