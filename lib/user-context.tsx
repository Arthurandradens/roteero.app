"use client";

import { createContext, useContext, useEffect } from "react";

export interface CurrentUser {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
}

const UserContext = createContext<CurrentUser | null>(null);

const STORAGE_KEY = "roteero_user";

export function UserProvider({
  user,
  children,
}: {
  user: CurrentUser;
  children: React.ReactNode;
}) {
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } catch {}
  }, [user]);

  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

export function useCurrentUser(): CurrentUser | null {
  return useContext(UserContext);
}
