-- Fix function search path mutable warning
-- Update generate_voter_id function with explicit search_path
CREATE OR REPLACE FUNCTION public.generate_voter_id()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    new_id TEXT;
BEGIN
    new_id := 'VTR' || to_char(now(), 'YYYY') || '-' || 
              lpad(floor(random() * 999999 + 1)::TEXT, 6, '0');
    RETURN new_id;
END;
$$;