import axios from 'axios';

export const a = axios.create({
    baseURL: 'http://localhost:3000/',
    timeout: 100000,
    headers: {
      'Content-Type': 'application/json'
    },
})