-- Real staff logins are linked to existing users and business memberships. No seed accounts.
CREATE TABLE IF NOT EXISTS business_staff_panels (
  id UUID PRIMARY KEY,
  membership_id UUID UNIQUE NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  panel_name VARCHAR(120) NOT NULL,
  role_tag VARCHAR(50) NOT NULL,
  allowed_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
