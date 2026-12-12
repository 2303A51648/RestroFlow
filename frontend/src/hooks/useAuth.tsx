import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { User, Session } from "@supabase/supabase-js";
import {
  getCurrentUser,
  login as loginLocally,
  logout as logoutLocally,
  signup as signupLocally,
  type User as LocalUser,
} from "@/lib/store";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const fromLocalUser = (localUser: LocalUser): { user: User; session: Session } => {
    const authUser = {
      id: localUser.id,
      app_metadata: {},
      user_metadata: { full_name: localUser.name },
      aud: "authenticated",
      email: localUser.email,
      created_at: new Date().toISOString(),
      role: "authenticated",
    } as unknown as User;
    const authSession = { user: authUser } as unknown as Session;
    return { user: authUser, session: authSession };
  };

  useEffect(() => {
    const localUser = getCurrentUser();
    if (localUser) {
      const localAuth = fromLocalUser(localUser);
      setSession(localAuth.session);
      setUser(localAuth.user);
    }
    setLoading(false);
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    const localUser = signupLocally(fullName, email, password);
    if (!localUser) return { error: "An account with this email already exists." };
    const localAuth = fromLocalUser(localUser);
    setSession(localAuth.session);
    setUser(localAuth.user);
    return { error: null };
  };

  const signIn = async (email: string, password: string) => {
    const localUser = loginLocally(email, password);
    if (!localUser) return { error: "Invalid email or password." };
    const localAuth = fromLocalUser(localUser);
    setSession(localAuth.session);
    setUser(localAuth.user);
    return { error: null };
  };

  const signOut = async () => {
    logoutLocally();
    setSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
