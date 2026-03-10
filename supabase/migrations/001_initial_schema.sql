-- Multi-tenant schema for Controlling BI Platform
-- Phase 1: Organizations, users, auth

-- Organizations (tenants)
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Org members (links auth.users to organizations with roles)
CREATE TABLE IF NOT EXISTS org_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'editor', 'viewer', 'member')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(org_id, user_id)
);

-- RLS
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own org" ON organizations
  FOR SELECT USING (
    id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins can update org" ON organizations
  FOR UPDATE USING (
    id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Users can view org_members of their org" ON org_members
  FOR SELECT USING (
    org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins can manage org_members" ON org_members
  FOR ALL USING (
    org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Phase 2: Raw layer (immutable)
CREATE TABLE IF NOT EXISTS raw_datasets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  source_file_path TEXT,
  raw_schema JSONB NOT NULL DEFAULT '{}',
  source_type TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS raw_data_rows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  raw_dataset_id UUID NOT NULL REFERENCES raw_datasets(id) ON DELETE CASCADE,
  row_index INT NOT NULL,
  row_data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE raw_datasets ENABLE ROW LEVEL SECURITY;
ALTER TABLE raw_data_rows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members can manage raw_datasets" ON raw_datasets
  FOR ALL USING (
    org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Org members can manage raw_data_rows" ON raw_data_rows
  FOR ALL USING (
    raw_dataset_id IN (SELECT id FROM raw_datasets WHERE org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid()))
  );

-- Phase 4: Derived layer
CREATE TABLE IF NOT EXISTS datasets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  raw_dataset_id UUID REFERENCES raw_datasets(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dataset_columns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_id UUID NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  original_name TEXT,
  type TEXT NOT NULL CHECK (type IN ('number', 'date', 'string', 'currency', 'percentage', 'boolean')),
  semantic_role TEXT,
  format TEXT,
  column_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(dataset_id, name)
);

CREATE TABLE IF NOT EXISTS data_rows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_id UUID NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  row_data JSONB NOT NULL DEFAULT '{}',
  period TEXT,
  raw_row_id UUID REFERENCES raw_data_rows(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Transformations
CREATE TABLE IF NOT EXISTS transformations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  raw_dataset_id UUID NOT NULL REFERENCES raw_datasets(id) ON DELETE CASCADE,
  dataset_id UUID REFERENCES datasets(id) ON DELETE SET NULL,
  name TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'applied')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transformation_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transformation_id UUID NOT NULL REFERENCES transformations(id) ON DELETE CASCADE,
  step_order INT NOT NULL,
  type TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Dashboards
CREATE TABLE IF NOT EXISTS dashboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{"pages":[]}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS for derived layer
ALTER TABLE datasets ENABLE ROW LEVEL SECURITY;
ALTER TABLE dataset_columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformations ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformation_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members datasets" ON datasets FOR ALL USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);

CREATE POLICY "Org members dataset_columns" ON dataset_columns FOR ALL USING (
  dataset_id IN (SELECT id FROM datasets WHERE org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid()))
);

CREATE POLICY "Org members data_rows" ON data_rows FOR ALL USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);

CREATE POLICY "Org members transformations" ON transformations FOR ALL USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);

CREATE POLICY "Org members transformation_steps" ON transformation_steps FOR ALL USING (
  transformation_id IN (SELECT id FROM transformations WHERE org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid()))
);

CREATE POLICY "Org members dashboards" ON dashboards FOR ALL USING (
  org_id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
);

-- Trigger: create default org + member on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id UUID;
  org_slug TEXT;
BEGIN
  org_slug := 'org-' || substr(replace(NEW.id::text, '-', ''), 1, 12);
  INSERT INTO organizations (name, slug)
  VALUES (COALESCE(NEW.raw_user_meta_data->>'org_name', 'La mia organizzazione'), org_slug)
  RETURNING id INTO new_org_id;
  INSERT INTO org_members (org_id, user_id, role)
  VALUES (new_org_id, NEW.id, 'admin');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_raw_data_rows_dataset ON raw_data_rows(raw_dataset_id);
CREATE INDEX IF NOT EXISTS idx_data_rows_dataset ON data_rows(dataset_id);
CREATE INDEX IF NOT EXISTS idx_data_rows_org ON data_rows(org_id);
CREATE INDEX IF NOT EXISTS idx_data_rows_period ON data_rows(period);
CREATE INDEX IF NOT EXISTS idx_datasets_org ON datasets(org_id);
