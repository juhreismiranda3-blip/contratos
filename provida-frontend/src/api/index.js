/*
  Ponto único de acesso à API. Em build normal usa o cliente HTTP real
  (client.js). Na build OFFLINE (VITE_OFFLINE=true) usa o mock em memória,
  para o app rodar sem backend num arquivo único.
*/
import * as real from "./client";
import * as mock from "./mock";

const backend = import.meta.env.VITE_OFFLINE === "true" ? mock : real;

export const api = backend.api;
export const ApiError = backend.ApiError;
export const getToken = backend.getToken;
export const getStoredUser = backend.getStoredUser;
export const clearSession = backend.clearSession;
