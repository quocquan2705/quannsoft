import { localAdapter } from "./local-adapter";
import { supabaseAdapter } from "./supabase-adapter";
import { GameBackend } from "./types";

const hasSupabaseEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export const backend: GameBackend = hasSupabaseEnv ? supabaseAdapter : localAdapter;

export function getStudentSessionToken(roomCode: string): string {
  const key = `quannsoft_player_session_${roomCode.trim().toUpperCase()}`;
  if (typeof window === "undefined") return "ssr";
  let token = window.localStorage.getItem(key);
  if (!token) {
    token = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, token);
  }
  return token;
}

export function saveHostToken(roomCode: string, hostToken: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`quannsoft_host_token_${roomCode.trim().toUpperCase()}`, hostToken);
}

export function getHostToken(roomCode: string): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(`quannsoft_host_token_${roomCode.trim().toUpperCase()}`) ?? "";
}
