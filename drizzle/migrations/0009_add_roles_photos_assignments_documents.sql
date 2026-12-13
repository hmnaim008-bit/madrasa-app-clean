CREATE TYPE public.app_role AS ENUM ('admin', 'teacher');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin'::public.app_role)
$$;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

ALTER TABLE public.students ADD COLUMN photo_url text;
ALTER TABLE public.teachers ADD COLUMN user_id uuid UNIQUE;

CREATE TABLE public.teacher_class_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, class_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_class_assignments TO authenticated;
GRANT ALL ON public.teacher_class_assignments TO service_role;
ALTER TABLE public.teacher_class_assignments ENABLE ROW LEVEL SECURITY;

CREATE SEQUENCE public.official_document_serial_seq;
CREATE TABLE public.official_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  serial_no bigint NOT NULL UNIQUE DEFAULT nextval('public.official_document_serial_seq'),
  document_type text NOT NULL CHECK (document_type IN ('transfer','testimonial','studentship','guardian_notice','teacher_appointment','teacher_experience')),
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES public.teachers(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((student_id IS NOT NULL) <> (teacher_id IS NOT NULL))
);
GRANT SELECT, INSERT ON public.official_documents TO authenticated;
GRANT USAGE ON SEQUENCE public.official_document_serial_seq TO authenticated;
GRANT ALL ON public.official_documents TO service_role;
GRANT ALL ON SEQUENCE public.official_document_serial_seq TO service_role;
ALTER TABLE public.official_documents ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_teacher_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.teachers WHERE user_id = auth.uid() AND status = 'active' LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.current_teacher_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_teacher_id() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_access_class(_class_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_admin() OR EXISTS (
    SELECT 1 FROM public.teacher_class_assignments
    WHERE teacher_id = public.current_teacher_id() AND class_id = _class_id
  )
$$;
REVOKE ALL ON FUNCTION public.can_access_class(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_class(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_access_student(_student_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_admin() OR EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = _student_id AND public.can_access_class(s.class_id)
  )
$$;
REVOKE ALL ON FUNCTION public.can_access_student(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_student(uuid) TO authenticated, service_role;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['departments','classes','students','attendance','hifz_logs','transactions','class_subjects','teachers','teacher_attendance','teacher_salaries','madrasa_settings'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Signed-in staff full access" ON public.%I', t);
  END LOOP;
END $$;

CREATE POLICY "Admins manage departments" ON public.departments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers view assigned departments" ON public.departments FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.classes c WHERE c.department_id = id AND public.can_access_class(c.id))
);
CREATE POLICY "Admins manage classes" ON public.classes FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers view assigned classes" ON public.classes FOR SELECT TO authenticated USING (public.can_access_class(id));
CREATE POLICY "Admins manage students" ON public.students FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers view assigned students" ON public.students FOR SELECT TO authenticated USING (public.can_access_student(id));
CREATE POLICY "Admins manage attendance" ON public.attendance FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers update assigned attendance" ON public.attendance FOR ALL TO authenticated USING (public.can_access_student(student_id)) WITH CHECK (public.can_access_student(student_id));
CREATE POLICY "Admins manage sabak" ON public.hifz_logs FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers update assigned sabak" ON public.hifz_logs FOR ALL TO authenticated USING (public.can_access_student(student_id)) WITH CHECK (public.can_access_student(student_id));
CREATE POLICY "Admins manage results" ON public.exam_results FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers update assigned results" ON public.exam_results FOR ALL TO authenticated USING (public.can_access_student(student_id)) WITH CHECK (public.can_access_student(student_id));
CREATE POLICY "Admins manage subjects" ON public.class_subjects FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers view assigned subjects" ON public.class_subjects FOR SELECT TO authenticated USING (public.can_access_class(class_id));
CREATE POLICY "Admins manage transactions" ON public.transactions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins manage settings" ON public.madrasa_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins manage teachers" ON public.teachers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers view own profile" ON public.teachers FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins manage teacher attendance" ON public.teacher_attendance FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers view own attendance" ON public.teacher_attendance FOR SELECT TO authenticated USING (teacher_id = public.current_teacher_id());

REVOKE INSERT, UPDATE, DELETE ON public.teacher_salaries FROM authenticated;
CREATE POLICY "Admins view salaries" ON public.teacher_salaries FOR SELECT TO authenticated USING (public.is_admin());

CREATE POLICY "Users view own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "Admins manage roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update roles" ON public.user_roles FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete roles" ON public.user_roles FOR DELETE TO authenticated USING (public.is_admin());
CREATE POLICY "Admins manage assignments" ON public.teacher_class_assignments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Teachers view own assignments" ON public.teacher_class_assignments FOR SELECT TO authenticated USING (teacher_id = public.current_teacher_id());
CREATE POLICY "Admins manage official documents" ON public.official_documents FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins upload student photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'student-photos' AND public.is_admin());
CREATE POLICY "Admins change student photos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'student-photos' AND public.is_admin()) WITH CHECK (bucket_id = 'student-photos' AND public.is_admin());
CREATE POLICY "Admins delete student photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'student-photos' AND public.is_admin());
CREATE POLICY "Staff view assigned student photos" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'student-photos' AND (
    public.is_admin() OR (
      (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$' AND
      public.can_access_student(((storage.foldername(name))[1])::uuid)
    )
  )
);

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;

CREATE OR REPLACE FUNCTION public.pay_teacher_salary(_teacher_id uuid, _month integer, _year integer, _amount numeric, _date date, _purpose text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE _tx uuid; _sid uuid; _salary numeric; _teacher_name text;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'ADMIN_REQUIRED'; END IF;
  SELECT monthly_salary, name INTO _salary, _teacher_name FROM public.teachers WHERE id = _teacher_id AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'TEACHER_NOT_FOUND'; END IF;
  IF _salary <= 0 OR _amount IS DISTINCT FROM _salary THEN RAISE EXCEPTION 'INVALID_SALARY_AMOUNT'; END IF;
  IF _month NOT BETWEEN 1 AND 12 OR _year NOT BETWEEN 2000 AND 2100 THEN RAISE EXCEPTION 'INVALID_SALARY_PERIOD'; END IF;
  IF EXISTS (SELECT 1 FROM public.teacher_salaries WHERE teacher_id = _teacher_id AND month = _month AND year = _year AND status = 'paid') THEN
    RAISE EXCEPTION 'ALREADY_PAID';
  END IF;
  INSERT INTO public.transactions (date, type, fund_category, purpose, amount)
  VALUES (_date, 'expense', 'general_fund', 'উস্তাদের হাদিয়া — ' || _teacher_name, _salary) RETURNING id INTO _tx;
  INSERT INTO public.teacher_salaries (teacher_id, month, year, amount, payment_date, status, transaction_id)
  VALUES (_teacher_id, _month, _year, _salary, _date, 'paid', _tx)
  ON CONFLICT (teacher_id, month, year) DO UPDATE SET amount = EXCLUDED.amount, payment_date = EXCLUDED.payment_date, status = 'paid', transaction_id = EXCLUDED.transaction_id
  RETURNING id INTO _sid;
  RETURN _sid;
END $$;
REVOKE ALL ON FUNCTION public.pay_teacher_salary(uuid,integer,integer,numeric,date,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pay_teacher_salary(uuid,integer,integer,numeric,date,text) TO authenticated;