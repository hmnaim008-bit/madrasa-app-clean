GRANT SELECT ON public.madrasa_settings TO anon;

CREATE POLICY "Public can view madrasa identity"
ON public.madrasa_settings
FOR SELECT
TO anon, authenticated
USING (id = 1);