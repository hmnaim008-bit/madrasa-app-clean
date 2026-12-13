CREATE OR REPLACE FUNCTION public.guardian_portal(_phone text, _admission_no text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s record; p text;
BEGIN
  p := right(regexp_replace(translate(coalesce(_phone,''), '০১২৩৪৫৬৭৮৯', '0123456789'), '\D', '', 'g'), 10);
  IF length(p) < 6 OR coalesce(trim(_admission_no),'') = '' THEN RETURN NULL; END IF;
  SELECT st.*, c.name AS class_name, d.name AS dept_name INTO s
  FROM students st LEFT JOIN classes c ON c.id = st.class_id LEFT JOIN departments d ON d.id = c.department_id
  WHERE lower(trim(translate(st.admission_no, '০১২৩৪৫৬৭৮৯', '0123456789'))) = lower(trim(translate(_admission_no, '০১২৩৪৫৬৭৮৯', '0123456789')))
    AND right(regexp_replace(translate(coalesce(st.guardian_phone,''), '০১২৩৪৫৬৭৮৯', '0123456789'), '\D', '', 'g'), 10) = p
  LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'student', jsonb_build_object('id', s.id, 'name', s.name, 'admission_no', s.admission_no, 'father_name', s.father_name,
      'student_type', s.student_type, 'class_name', s.class_name, 'dept_name', s.dept_name),
    'settings', (SELECT to_jsonb(m) - 'id' - 'updated_at' FROM madrasa_settings m WHERE id = 1),
    'hifz', coalesce((SELECT jsonb_agg(to_jsonb(h) ORDER BY h.date DESC) FROM (SELECT date, sabak, sabaki, amukhta, quality, teacher_remark FROM hifz_logs WHERE student_id = s.id ORDER BY date DESC LIMIT 60) h), '[]'::jsonb),
    'attendance', coalesce((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.date DESC) FROM (SELECT date, status FROM attendance WHERE student_id = s.id AND date >= current_date - 365 ORDER BY date DESC) a), '[]'::jsonb),
    'fees', coalesce((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.date DESC) FROM (SELECT id, date, receipt_no, purpose, fund_category, amount FROM transactions WHERE student_id = s.id AND type = 'income') t), '[]'::jsonb),
    'results', coalesce((SELECT jsonb_agg(to_jsonb(r)) FROM (SELECT id, exam_name, subject, marks FROM exam_results WHERE student_id = s.id) r), '[]'::jsonb),
    'positions', coalesce((SELECT jsonb_agg(jsonb_build_object('exam_name', x.exam_name, 'position', x.pos, 'of', x.cnt)) FROM (
        SELECT exam_name, student_id, rank() OVER (PARTITION BY exam_name ORDER BY sum(marks) DESC) AS pos, count(*) OVER (PARTITION BY exam_name) AS cnt
        FROM exam_results er JOIN students st2 ON st2.id = er.student_id
        WHERE st2.class_id IS NOT DISTINCT FROM s.class_id GROUP BY exam_name, student_id) x WHERE x.student_id = s.id), '[]'::jsonb)
  );
END $$;
REVOKE ALL ON FUNCTION public.guardian_portal(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guardian_portal(text, text) TO anon, authenticated;