import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  supabase,
  signInWithEmail as _signInWithEmail,
  signUpWithEmail as _signUpWithEmail,
  signOut as _signOut,
  resetPassword as _resetPassword,
  updatePassword as _updatePassword,
  enrollTOTP as _enrollTOTP,
  challengeAndVerify as _challengeAndVerify,
  listMFAMethods as _listMFAMethods,
  unenrollMFA as _unenrollMFA,
  getAALLevel as _getAALLevel,
  type MFAFactor,
} from './supabase';
import * as authHelpers from './auth';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  mfaVerified: boolean;
  aalLevel: string;
  mfaFactors: MFAFactor[];
  signIn: typeof _signInWithEmail;
  signUp: typeof _signUpWithEmail;
  signOut: typeof _signOut;
  resetPassword: typeof _resetPassword;
  updatePassword: typeof _updatePassword;
  enrollTOTP: typeof _enrollTOTP;
  verifyTOTP: typeof _challengeAndVerify;
  listMFAMethods: typeof _listMFAMethods;
  unenrollMFA: typeof _unenrollMFA;
  refreshSession: () => Promise<void>;
  refreshMFAFactors: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mfaVerified, setMfaVerified] = useState(false);
  const [aalLevel, setAalLevel] = useState<string>('aal1');
  const [mfaFactors, setMfaFactors] = useState<MFAFactor[]>([]);

  const checkMFAStatus = useCallback(async (currentSession: Session | null) => {
    if (!currentSession) {
      setMfaVerified(false);
      setAalLevel('aal1');
      return;
    }

    const aal = currentSession.app_metadata?.aal || 'aal1';
    setAalLevel(aal);
    setMfaVerified(aal === 'aal2');
  }, []);

  const refreshMFAFactors = useCallback(async () => {
    const factors = await authHelpers.listMFAMethods();
    setMfaFactors(factors);
  }, []);

  const refreshSession = useCallback(async () => {
    const {
      data: { session: newSession },
    } = await supabase.auth.getSession();
    setSession(newSession);
    setUser(newSession?.user ?? null);
    await checkMFAStatus(newSession);
    await refreshMFAFactors();
  }, [checkMFAStatus, refreshMFAFactors]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (!mounted) return;
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      checkMFAStatus(initialSession);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      await checkMFAStatus(newSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [checkMFAStatus]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await authHelpers.signInWithEmail(email, password);
      if (!result.error) {
        await refreshSession();
      }
      return result;
    },
    [refreshSession]
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      const result = await authHelpers.signUpWithEmail(email, password);
      return result;
    },
    []
  );

  const signOut = useCallback(async () => {
    const result = await authHelpers.signOut();
    setSession(null);
    setUser(null);
    setMfaVerified(false);
    setAalLevel('aal1');
    setMfaFactors([]);
    return result;
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    return authHelpers.resetPassword(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    return authHelpers.updatePassword(newPassword);
  }, []);

  const enrollTOTP = useCallback(async (friendlyName?: string) => {
    return authHelpers.enrollTOTP(friendlyName);
  }, []);

  const verifyTOTP = useCallback(
    async (factorId: string, code: string) => {
      const result = await authHelpers.challengeAndVerify(factorId, code);
      if (result.verified) {
        await refreshSession();
      }
      return result;
    },
    [refreshSession]
  );

  const listMFAMethods = useCallback(async () => {
    return authHelpers.listMFAMethods();
  }, []);

  const unenrollMFA = useCallback(
    async (factorId: string) => {
      const result = await authHelpers.unenrollMFA(factorId);
      if (!result.error) {
        await refreshMFAFactors();
      }
      return result;
    },
    [refreshMFAFactors]
  );

  const value: AuthContextType = {
    session,
    user,
    loading,
    mfaVerified,
    aalLevel,
    mfaFactors,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    enrollTOTP,
    verifyTOTP,
    listMFAMethods,
    unenrollMFA,
    refreshSession,
    refreshMFAFactors,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
