ALTER TABLE public.air_community ADD COLUMN is_shared boolean NOT NULL DEFAULT false;
UPDATE public.air_community SET is_shared = true;
ALTER POLICY public_actions ON public.air_community USING (is_shared = true);
CREATE POLICY owner_read_actions ON public.air_community FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
REVOKE SELECT ON public.air_community FROM anon, authenticated;
GRANT SELECT (id, action, created_at, is_shared) ON public.air_community TO anon, authenticated;
COMMENT ON COLUMN public.air_community.is_shared IS 'Explicit public sharing consent. New records are private unless the share action opts in.';