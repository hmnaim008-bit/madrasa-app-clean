CREATE TABLE public.teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  designation text NOT NULL,
  phone text,
  joining_date date,
  monthly_salary numeric NOT NULL DEFAULT 0 CHECK (monthly_salary >= 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.teacher_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL CHECK (status IN ('present','absent','leave')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, date)
);
CREATE TABLE public.teacher_salaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  year integer NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  payment_date date,
  status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('paid','unpaid')),
  transaction_id uuid REFERENCES public.transactions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, month, year)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teachers, public.teacher_attendance, public.teacher_salaries TO authenticated;
GRANT ALL ON public.teachers, public.teacher_attendance, public.teacher_salaries TO service_role;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_salaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in staff full access" ON public.teachers FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in staff full access" ON public.teacher_attendance FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in staff full access" ON public.teacher_salaries FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.pay_teacher_salary(_teacher_id uuid, _month integer, _year integer, _amount numeric, _date date, _purpose text)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE _tx uuid; _sid uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM teacher_salaries WHERE teacher_id=_teacher_id AND month=_month AND year=_year AND status='paid') THEN
    RAISE EXCEPTION 'ALREADY_PAID';
  END IF;
  INSERT INTO transactions (date, type, fund_category, purpose, amount)
  VALUES (_date, 'expense', 'general_fund', _purpose, _amount) RETURNING id INTO _tx;
  INSERT INTO teacher_salaries (teacher_id, month, year, amount, payment_date, status, transaction_id)
  VALUES (_teacher_id, _month, _year, _amount, _date, 'paid', _tx)
  ON CONFLICT (teacher_id, month, year) DO UPDATE SET amount=EXCLUDED.amount, payment_date=EXCLUDED.payment_date, status='paid', transaction_id=EXCLUDED.transaction_id
  RETURNING id INTO _sid;
  RETURN _sid;
END $$;
REVOKE ALL ON FUNCTION public.pay_teacher_salary(uuid,integer,integer,numeric,date,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pay_teacher_salary(uuid,integer,integer,numeric,date,text) TO authenticated;