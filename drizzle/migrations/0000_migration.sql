CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_no text NOT NULL UNIQUE,
  name text NOT NULL,
  father_name text,
  guardian_phone text,
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  student_type text NOT NULL DEFAULT 'residential' CHECK (student_type IN ('residential','non_residential','day_care')),
  boarding_type text NOT NULL DEFAULT 'paid' CHECK (boarding_type IN ('paid','lillah','half_free')),
  monthly_fee numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT current_date,
  status text NOT NULL CHECK (status IN ('present','absent','leave')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, date)
);
CREATE TABLE public.hifz_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT current_date,
  sabak text,
  sabaki text,
  amukhta text,
  quality text NOT NULL DEFAULT 'jayyid' CHECK (quality IN ('mumtaz','jayyid','weak')),
  teacher_remark text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL DEFAULT current_date,
  type text NOT NULL CHECK (type IN ('income','expense')),
  fund_category text NOT NULL CHECK (fund_category IN ('general_fund','zakat_lillah_fund')),
  purpose text NOT NULL,
  student_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  receipt_no text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Block expenses that would push a fund below zero (funds kept strictly separate)
CREATE OR REPLACE FUNCTION public.check_fund_balance()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE bal numeric;
BEGIN
  IF NEW.type = 'expense' THEN
    SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END),0) INTO bal
    FROM public.transactions WHERE fund_category = NEW.fund_category AND id <> NEW.id;
    IF bal - NEW.amount < 0 THEN
      RAISE EXCEPTION 'INSUFFICIENT_FUND';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_check_fund_balance BEFORE INSERT OR UPDATE ON public.transactions
FOR EACH ROW EXECUTE FUNCTION public.check_fund_balance();

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['departments','classes','students','attendance','hifz_logs','transactions'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Signed-in staff full access" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;

INSERT INTO public.departments (name, sort_order) VALUES ('নূরানী বিভাগ',1),('হিফজ বিভাগ',2),('কিতাব বিভাগ',3);
INSERT INTO public.classes (department_id, name, sort_order)
SELECT d.id, c.name, c.ord FROM public.departments d
JOIN (VALUES
 ('নূরানী বিভাগ','শিশু শ্রেণি',1),('নূরানী বিভাগ','নূরানী ১ম',2),('নূরানী বিভাগ','নূরানী ২য়',3),('নূরানী বিভাগ','নাযেরা',4),
 ('হিফজ বিভাগ','হিফজ ১ম গ্রুপ',1),('হিফজ বিভাগ','হিফজ ২য় গ্রুপ',2),('হিফজ বিভাগ','দাওর',3),
 ('কিতাব বিভাগ','মিজান',1),('কিতাব বিভাগ','নাহবেমীর',2),('কিতাব বিভাগ','হেদায়াতুন্নাহু',3),('কিতাব বিভাগ','কাফিয়া',4),('কিতাব বিভাগ','জালালাইন',5),('কিতাব বিভাগ','মিশকাত',6),('কিতাব বিভাগ','দাওরায়ে হাদিস',7)
) AS c(dept,name,ord) ON c.dept = d.name;