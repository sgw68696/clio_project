import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import {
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
} from './auth';
import * as authHelpers from './auth';
import {
  clearPendingCheckout,
  clearPersistedCart,
} from './genie-checkout';
import {
  recordSessionStart,
  getSessionAgeStatus,
  clearSessionStart,
  SESSION_CHECK_INTERVAL_MS,
} from './session-timeout';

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

function getAALFromToken(accessToken: string): string {
  try {
    const payload = JSON.parse(atob(accessToken.split('.')[1]));
    return (payload.aal as string) || 'aal1';
  } catch {
    return 'aal1';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mfaVerified, setMfaVerified] = useState(false);
  const [aalLevel, setAalLevel] = useState<string>('aal1');
  const [mfaFactors, setMfaFactors] = useState<MFAFactor[]>([]);
  const userIdRef = useRef<string | null>(null);
  const expiryInProgressRef = useRef(false);

  const checkMFAStatus = useCallback(async (currentSession: Session | null) => {
    if (!currentSession) {
      setMfaVerified(false);
      setAalLevel('aal1');
      return;
    }

    const aal = getAALFromToken(currentSession.access_token);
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

  useEffect(() => {
    if (!user) return;

    userIdRef.current = user.id;

    if (getSessionAgeStatus(user.id) === 'invalid') {
      recordSessionStart(user.id, user.app_metadata?.role as string | undefined);
    }

    const forceExpiredLogout = async () => {
      const currentUserId = userIdRef.current;
      if (expiryInProgressRef.current) return;
      if (!currentUserId) return;

      const status = getSessionAgeStatus(currentUserId);
      if (status === 'valid') return;

      if (status === 'invalid') {
        // Missing or untrustworthy local timestamp. The Supabase session is the
        // authoritative proof of authentication, so restart the age clock
        // instead of logging out — this avoids false logouts (cleared storage,
        // a new tab) and cannot create a redirect loop.
        recordSessionStart(
          currentUserId,
          user.app_metadata?.role as string | undefined
        );
        return;
      }

      // status === 'expired' → genuine maximum-session-age breach.
      expiryInProgressRef.current = true;

      const isAdmin =
        user.app_metadata?.role === 'admin' ||
        user.app_metadata?.role === 'staff';

      await authHelpers.signOut();
      clearSessionStart(currentUserId);
      clearPendingCheckout();
      clearPersistedCart();
      userIdRef.current = null;
      setSession(null);
      setUser(null);
      setMfaVerified(false);
      setAalLevel('aal1');
      setMfaFactors([]);

      const base =
        __BASE_PATH__ && __BASE_PATH__ !== '/' ? __BASE_PATH__ : '';
      const loginPath = isAdmin ? `${base}/admin/login` : `${base}/client/login`;
      window.location.assign(`${loginPath}?expired=1`);
    };

    void forceExpiredLogout();

    const checkInterval = setInterval(() => {
      void forceExpiredLogout();
    }, SESSION_CHECK_INTERVAL_MS);

    const handleVisibility = () => {
      if (!document.hidden) void forceExpiredLogout();
    };
    const handleFocus = () => {
      void forceExpiredLogout();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(checkInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [user]);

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
    if (userIdRef.current) {
      clearSessionStart(userIdRef.current);
      userIdRef.current = null;
    }
    const result = await authHelpers.signOut();
    clearPendingCheckout();
    clearPersistedCart();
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
