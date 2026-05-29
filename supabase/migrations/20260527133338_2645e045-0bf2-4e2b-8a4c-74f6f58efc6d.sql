ALTER TABLE public.contact_messages ADD COLUMN user_id uuid;

GRANT SELECT ON public.contact_messages TO authenticated;

CREATE POLICY "Users view own contact messages"
ON public.contact_messages
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);