import type { CloudConfig } from './storage';

export type SocialProvider = 'google' | 'apple' | 'facebook';

export interface SocialUserProfile {
  email: string;
  name: string;
  provider: SocialProvider;
}

/**
 * Initiates OAuth via Supabase Auth (supports Google, Apple, Facebook)
 * or returns a clear configuration notice if not yet configured.
 */
export function startSocialOAuth(
  provider: SocialProvider,
  cfg: CloudConfig
): { started: boolean; error?: string } {
  if (cfg.enabled && cfg.supabaseUrl && cfg.supabaseAnonKey) {
    const base = cfg.supabaseUrl.replace(/\/$/, '');
    const redirectTo = encodeURIComponent(window.location.origin + window.location.pathname);
    window.location.href = `${base}/auth/v1/authorize?provider=${provider}&redirect_to=${redirectTo}`;
    return { started: true };
  }

  if (provider === 'google' && cfg.googleClientId) {
    const redirectUri = encodeURIComponent(window.location.origin + window.location.pathname);
    const clientId = encodeURIComponent(cfg.googleClientId.trim());
    const scope = encodeURIComponent('openid email profile');
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=token&scope=${scope}`;
    return { started: true };
  }

  if (provider === 'facebook' && cfg.facebookAppId) {
    const redirectUri = encodeURIComponent(window.location.origin + window.location.pathname);
    const appId = encodeURIComponent(cfg.facebookAppId.trim());
    window.location.href = `https://www.facebook.com/v19.0/dialog/oauth?client_id=${appId}&redirect_uri=${redirectUri}&response_type=token&scope=email,public_profile`;
    return { started: true };
  }

  if (provider === 'apple' && cfg.appleClientId) {
    const redirectUri = encodeURIComponent(window.location.origin + window.location.pathname);
    const clientId = encodeURIComponent(cfg.appleClientId.trim());
    window.location.href = `https://appleid.apple.com/auth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=name%20email&response_mode=fragment`;
    return { started: true };
  }

  const label = provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : 'Facebook';
  return {
    started: false,
    error: `La connexion via ${label} n'est pas encore activée par l'administrateur (configurez Supabase Auth ou l'ID Client ${label} dans Espace Admin → Activité & Cloud Sync).`,
  };
}

/**
 * Checks URL hash on return from OAuth redirect (Supabase or Google implicit token)
 */
export async function handleOAuthReturn(cfg: CloudConfig): Promise<SocialUserProfile | null> {
  const hash = window.location.hash;
  if (!hash || !hash.includes('access_token=')) return null;

  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const accessToken = params.get('access_token');
  if (!accessToken) return null;

  // Clean hash from URL immediately
  window.history.replaceState(null, '', window.location.pathname + window.location.search);

  try {
    if (cfg.enabled && cfg.supabaseUrl && cfg.supabaseAnonKey) {
      const base = cfg.supabaseUrl.replace(/\/$/, '');
      const res = await fetch(`${base}/auth/v1/user`, {
        headers: {
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.ok) {
        const u = await res.json();
        if (u?.email) {
          return {
            email: String(u.email).toLowerCase(),
            name: String(u.user_metadata?.full_name || u.email.split('@')[0]),
            provider: (u.app_metadata?.provider as SocialProvider) || 'google',
          };
        }
      }
    }

    // Fallback: Google userinfo endpoint if direct Google OAuth was used
    const gRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (gRes.ok) {
      const gu = await gRes.json();
      if (gu?.email) {
        return {
          email: String(gu.email).toLowerCase(),
          name: String(gu.name || gu.email.split('@')[0]),
          provider: 'google',
        };
      }
    }
  } catch {
    // ignore network failure
  }
  return null;
}
