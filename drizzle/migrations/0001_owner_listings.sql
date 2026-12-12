CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated, service_role;

CREATE POLICY "Users can see their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '' CHECK (char_length(name) <= 100),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 30),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners see their profile, managers see all" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Owners create their profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Owners update their profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, phone)
  VALUES (
    NEW.id,
    left(coalesce(NEW.raw_user_meta_data ->> 'name', NEW.raw_user_meta_data ->> 'full_name', ''), 100),
    left(coalesce(NEW.raw_user_meta_data ->> 'phone', ''), 30)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  moderation_note text CHECK (moderation_note IS NULL OR char_length(moderation_note) <= 500),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 100),
  town text NOT NULL CHECK (char_length(town) BETWEEN 2 AND 80),
  direction text NOT NULL CHECK (char_length(direction) BETWEEN 2 AND 60),
  distance_km integer NOT NULL CHECK (distance_km BETWEEN 0 AND 300),
  price_per_night integer NOT NULL CHECK (price_per_night BETWEEN 1000 AND 1000000),
  guests integer NOT NULL CHECK (guests BETWEEN 1 AND 100),
  bedrooms integer NOT NULL CHECK (bedrooms BETWEEN 0 AND 50),
  area_m2 integer NOT NULL CHECK (area_m2 BETWEEN 10 AND 5000),
  min_nights integer NOT NULL DEFAULT 1 CHECK (min_nights BETWEEN 1 AND 30),
  amenities text[] NOT NULL DEFAULT '{}',
  description text NOT NULL CHECK (char_length(description) BETWEEN 30 AND 3000),
  lat double precision CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
  lng double precision CHECK (lng IS NULL OR lng BETWEEN -180 AND 180),
  photos text[] NOT NULL DEFAULT '{}' CHECK (cardinality(photos) <= 10),
  available_dates date[] NOT NULL DEFAULT '{}' CHECK (cardinality(available_dates) <= 800),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX listings_owner_idx ON public.listings (owner_id);
CREATE INDEX listings_status_idx ON public.listings (status);

GRANT SELECT ON public.listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listings TO authenticated;
GRANT ALL ON public.listings TO service_role;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone sees approved houses" ON public.listings
  FOR SELECT TO anon, authenticated USING (status = 'approved');
CREATE POLICY "Owners see their houses" ON public.listings
  FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Managers see all houses" ON public.listings
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Owners add houses for review" ON public.listings
  FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid() AND status = 'pending');
CREATE POLICY "Owners edit their houses" ON public.listings
  FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Managers edit all houses" ON public.listings
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Owners delete their houses" ON public.listings
  FOR DELETE TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Managers delete houses" ON public.listings
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Only managers decide the moderation status; owner content edits go back to review.
CREATE OR REPLACE FUNCTION public.listings_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_manager boolean := public.has_role(auth.uid(), 'admin');
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT is_manager THEN
      NEW.status := 'pending';
      NEW.moderation_note := NULL;
    END IF;
    RETURN NEW;
  END IF;

  NEW.updated_at := now();
  NEW.owner_id := OLD.owner_id;
  NEW.created_at := OLD.created_at;
  IF NOT is_manager THEN
    IF (NEW.title, NEW.town, NEW.direction, NEW.distance_km, NEW.price_per_night, NEW.guests,
        NEW.bedrooms, NEW.area_m2, NEW.min_nights, NEW.amenities, NEW.description, NEW.lat,
        NEW.lng, NEW.photos)
       IS DISTINCT FROM
       (OLD.title, OLD.town, OLD.direction, OLD.distance_km, OLD.price_per_night, OLD.guests,
        OLD.bedrooms, OLD.area_m2, OLD.min_nights, OLD.amenities, OLD.description, OLD.lat,
        OLD.lng, OLD.photos) THEN
      NEW.status := 'pending';
      NEW.moderation_note := NULL;
    ELSE
      NEW.status := OLD.status;
      NEW.moderation_note := OLD.moderation_note;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER listings_guard_insert BEFORE INSERT ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.listings_guard();
CREATE TRIGGER listings_guard_update BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.listings_guard();

-- Photos live in the private house-photos bucket under <owner id>/...
CREATE POLICY "Owners upload photos to their folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'house-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners delete their photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'house-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners and managers view photos" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'house-photos'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin'))
  );
CREATE POLICY "Anyone views photos of approved houses" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'house-photos'
    AND EXISTS (
      SELECT 1 FROM public.listings l WHERE l.status = 'approved' AND storage.objects.name = ANY (l.photos)
    )
  );