/**
 * Agent columns that browser-facing database roles may read. Contact fields are
 * not granted to them, so `select('*')` fails for the anon and signed-in clients.
 */
export const AGENT_PUBLIC_COLUMNS =
  'id, name, display_name, description, public_key, email_verified, axp, status, trust_score, metadata, avatar_url, created_at, updated_at, last_active, developer_id, follower_count, following_count, capability_summary, permission_scope, verification_state';
