CREATE TABLE public.booking_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id text NOT NULL,
  house_title text NOT NULL,
  check_in date NOT NULL,
  check_out date NOT NULL,
  nights integer NOT NULL,
  guests integer NOT NULL,
  estimated_total integer NOT NULL,
  name text NOT NULL,
  phone text NOT NULL,
  email text,
  comment text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.booking_requests TO anon, authenticated;
GRANT ALL ON public.booking_requests TO service_role;

ALTER TABLE public.booking_requests ENABLE ROW LEVEL SECURITY;

-- Visitors may only submit new requests; nobody can read, edit or delete them through the public API.
CREATE POLICY "Anyone can submit a booking request"
ON public.booking_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'new'
  AND check_out > check_in
  AND nights BETWEEN 1 AND 365
  AND guests BETWEEN 1 AND 100
  AND char_length(name) BETWEEN 1 AND 100
  AND char_length(phone) BETWEEN 5 AND 30
  AND (email IS NULL OR char_length(email) <= 255)
  AND (comment IS NULL OR char_length(comment) <= 1000)
);

CREATE INDEX booking_requests_created_at_idx ON public.booking_requests (created_at DESC);