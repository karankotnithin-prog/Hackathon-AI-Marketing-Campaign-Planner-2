"""
Two Supabase clients, on purpose:

- `supabase_anon`: uses the public anon key. Used for operations that should
  run AS the requesting user (e.g. sign-in, so Supabase Auth's own rate
  limiting and RLS apply normally).

- `supabase_admin`: uses the service-role key, which bypasses RLS entirely.
  ONLY ever used server-side, and only for actions that genuinely require
  elevated privileges (checking whether an email is already registered,
  sending verification/reset emails on demand, admin user management).
  Never expose the service-role key to the client.
"""

from supabase import create_client, Client
from app.core.config import settings

supabase_anon: Client = create_client(settings.supabase_url, settings.supabase_anon_key)
supabase_admin: Client = create_client(settings.supabase_url, settings.supabase_service_role_key)
