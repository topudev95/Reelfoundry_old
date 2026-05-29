CREATE TABLE public.pricing_tiers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  price_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'usd',
  description text,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  stripe_price_id text,
  stripe_product_id text,
  featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.pricing_tiers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pricing_tiers TO authenticated;
GRANT ALL ON public.pricing_tiers TO service_role;

ALTER TABLE public.pricing_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active tiers are publicly viewable"
  ON public.pricing_tiers FOR SELECT
  USING (active = true OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins manage tiers"
  ON public.pricing_tiers FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TRIGGER pricing_tiers_set_updated_at
  BEFORE UPDATE ON public.pricing_tiers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.pricing_tiers (name, price_cents, currency, description, features, stripe_price_id, stripe_product_id, featured, sort_order) VALUES
  ('Starter', 49900, 'usd', 'For solo creators and side projects.',
   '["1 active request","48h turnaround","Brand kit setup","Email support"]'::jsonb,
   'price_1TbiXtLVxMrKdbzMat4uQvdp', 'prod_UauMEORmTVuEUF', false, 1),
  ('Studio', 149900, 'usd', 'For growing teams that ship weekly.',
   '["3 active requests","24h turnaround","Motion + design","Slack channel"]'::jsonb,
   'price_1TbiX4LVxMrKdbzMfSWBnGfY', 'prod_UauLvhuyl320uc', true, 2),
  ('Agency', 349900, 'usd', 'For brands with non-stop output.',
   '["Unlimited requests","Same-day priority","Dedicated producer","Quarterly strategy"]'::jsonb,
   'price_1TbiYYLVxMrKdbzMNitaD3pH', 'prod_UauNeNgL3WGFyG', false, 3);