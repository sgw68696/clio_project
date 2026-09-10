import { supabase } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  aalLevel: string;
}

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

  const aalLevel = data.session.app_metadata?.aal || 'aal1';
  const enrolledFactors = data.session.user.factors || [];
  const hasMFA = enrolledFactors.some(
    (f: { status: string }) => f.status === 'verified'
  );

  return {
    error: null,
    user: data.user,
    mfaRequired: hasMFA && aalLevel !== 'aal2',
    aalLevel,
  };
}

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role: 'client' },
    },
  });

  if (error) {
    return { error: error.message, user: null };
  }

  return { error: null, user: data.user };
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
      role: (user.user_metadata?.role as string) || 'client',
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

export async function getAALLevel(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  return data.session?.app_metadata?.aal || 'aal1';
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
  const { data, error } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: (
      await supabase.auth.mfa.challenge({ factorId })
    ).data?.id || '',
    code,
  });

  if (error) {
    return { error: error.message, verified: false };
  }

  return { error: null, verified: true };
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
