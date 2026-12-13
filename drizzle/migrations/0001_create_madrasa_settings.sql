CREATE TABLE public.madrasa_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  madrasa_name text NOT NULL DEFAULT 'সাটুরিয়া মডেল মাদ্রাসা',
  address text DEFAULT 'চর সাটুরিয়া, সাটুরিয়া, মানিকগঞ্জ',
  phone text,
  established_year text DEFAULT '২০২২',
  logo_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.madrasa_settings TO authenticated;
GRANT ALL ON public.madrasa_settings TO service_role;
ALTER TABLE public.madrasa_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in staff full access" ON public.madrasa_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);
INSERT INTO public.madrasa_settings (id) VALUES (1);