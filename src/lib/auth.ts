import { supabase } from './supabase';
import { siteLanguage } from '@/config/site';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  aalLevel: string;
}

export type AuthenticatorAssuranceLevel = 'aal1' | 'aal2';

/**
 * Current MFA gate status for the signed-in user.
 * - 'none'   → not authenticated
 * - 'setup'  → authenticated at aal1 with no verified factor (must enroll TOTP)
 * - 'verify' → authenticated at aal1 with a verified factor (must verify TOTP)
 * - 'ok'     → authenticated at aal2 (verification complete)
 */
export type MFAGateState = 'none' | 'setup' | 'verify' | 'ok';

export interface MFAFactor {
  id: string;
  type: string;
  friendlyName: string | null;
  status: string;
  created_at: string;
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message, user: null, mfaRequired: false };
  }

  if (!data.session) {
    return { error: 'No session created', user: null, mfaRequired: false };
  }

  // Decode aal from the JWT instead of calling locked auth-js methods.
  // This avoids potential deadlocks when the lock from signInWithPassword
  // is still held during _notifyAllSubscribers.
  let aalLevel: string = 'aal1';
  try {
    const payload = JSON.parse(
      atob(data.session.access_token.split('.')[1])
    );
    aalLevel = (payload.aal as string) || 'aal1';
  } catch {
    // default to aal1
  }

  // We can't safely check factors here (locked method).
  // The caller should check MFA status after the session is established.
  // Assume MFA may be required; the auth context will resolve the actual state.
  return {
    error: null,
    user: data.user,
    mfaRequired: aalLevel !== 'aal2',
    aalLevel,
  };
}

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // The language is decided by which of the two sites this build is, not by
      // anything the client chooses. It travels as user metadata and is written
      // to clients.preferred_language exactly once, by the handle_new_user
      // trigger at row creation — never from the browser, never at login.
      //
      // `role` is deliberately absent. Role lives in app_metadata.role, which
      // only the Supabase admin API or direct SQL can set; putting it in
      // options.data would only ever write raw_user_meta_data, which nothing
      // reads for authorisation. It was misleading, and it is gone.
      data: { preferred_language: siteLanguage() },
      // The confirmation link must land back on a page that resumes a pending
      // checkout. The login page resumes it under the "Signed in" hydration
      // path, so a just-confirmed user is dropped straight back onto the
      // purchase flow (not the homepage).
      emailRedirectTo: `${window.location.origin}/client/login`,
    },
  });

  if (error) {
    return { error: error.message, user: null, emailConfirmationRequired: false, alreadyExists: false };
  }

  if (!data.user) {
    return { error: 'Unable to create the account. Please try again.', user: null, emailConfirmationRequired: false, alreadyExists: false };
  }

  const emailConfirmationRequired = !data.session;

  let alreadyExists = false;
  if (emailConfirmationRequired) {
    // Supabase returns an empty `identities` array for a repeated signup
    // (the user already exists) and one identity for a genuinely new user
    // that still needs confirmation. Detect it here.
    const authResult = data as unknown as { identities: unknown[] | null };
    const identitiesEmpty =
      authResult.identities != null && authResult.identities.length === 0;
    if (identitiesEmpty) {
      alreadyExists = true;
    } else if (authResult.identities == null) {
      // Fallback for servers that don't surface `identities`: if we can sign
      // in with these exact credentials, the account already exists.
      const { data: probeData } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      alreadyExists = !!probeData.user;
    }
  }

  if (alreadyExists) {
    return { error: null, user: null, emailConfirmationRequired: false, alreadyExists: true };
  }

  return {
    error: null,
    user: data.user,
    emailConfirmationRequired,
    alreadyExists: false,
  };
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error: error?.message || null };
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/client/reset-password`,
  });

  return { error: error?.message || null };
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  return { error: error?.message || null };
}

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { user: null, error: error?.message || 'Not authenticated' };
  }

  return {
    user: {
      id: user.id,
      email: user.email || '',
      role: (user.app_metadata?.role as string) || 'client',
    },
    error: null,
  };
}

export async function getSession() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  return { session, error: error?.message || null };
}

/**
 * Get the user's current Authenticator Assurance Level using Supabase's
 * native API. This reads the `aal` claim from the access token and is
 * authoritative — it must not be derived from `app_metadata`.
 */
export async function getAssuranceLevel(): Promise<AuthenticatorAssuranceLevel | null> {
  const { data, error } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data || !data.currentLevel) {
    return null;
  }
  return data.currentLevel as AuthenticatorAssuranceLevel;
}

export async function getAALLevel(): Promise<string> {
  return (await getAssuranceLevel()) || 'aal1';
}

export function isMFAEnabled(): boolean {
  const v = import.meta.env.VITE_MFA_ENABLED;
  if (v === undefined || v === '') return true;
  return String(v).toLowerCase() === 'true';
}

export async function getMFAGateState(): Promise<MFAGateState> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return 'none';

  if (!isMFAEnabled()) return 'ok';

  const aal = await getAssuranceLevel();
  if (aal === 'aal2') return 'ok';

  const hasVerifiedFactor = (await listMFAMethods()).some(
    (f) => f.status === 'verified'
  );
  return hasVerifiedFactor ? 'verify' : 'setup';
}

export async function enrollTOTP(friendlyName?: string) {
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: friendlyName || 'Authenticator App',
  });

  if (error) {
    return { error: error.message, totpUri: null, secret: null, factorId: null };
  }

  return {
    error: null,
    totpUri: data.totp.uri,
    secret: data.totp.secret,
    factorId: data.id,
  };
}

export async function verifyTOTP(factorId: string, code: string) {
  return challengeAndVerify(factorId, code);
}

export async function challengeAndVerify(factorId: string, code: string) {
  const { data: challengeData, error: challengeError } =
    await supabase.auth.mfa.challenge({ factorId });

  if (challengeError) {
    return { error: challengeError.message, verified: false };
  }

  const { data, error } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challengeData.id,
    code,
  });

  if (error) {
    return { error: error.message, verified: false };
  }

  return { error: null, verified: true };
}

export async function listMFAMethods(): Promise<MFAFactor[]> {
  const { data, error } = await supabase.auth.mfa.listFactors();

  if (error) {
    return [];
  }

  return [
    ...(data.totp || []),
    ...(data.phone || []),
  ].map((f) => ({
    id: f.id,
    type: f.factor_type,
    friendlyName: f.friendly_name,
    status: f.status,
    created_at: f.created_at,
  }));
}

export async function unenrollMFA(factorId: string) {
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  return { error: error?.message || null };
}

export function onAuthStateChange(
  callback: (event: string, session: any) => void
) {
  return supabase.auth.onAuthStateChange(callback);
}
