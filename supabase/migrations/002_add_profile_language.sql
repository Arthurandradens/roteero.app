ALTER TABLE public.profiles
  ADD COLUMN language text NOT NULL DEFAULT 'pt-BR'
  CHECK (language IN ('pt-BR', 'en'));
