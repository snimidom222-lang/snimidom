ALTER TABLE public.listings ADD COLUMN weekend_price_per_night integer;
ALTER TABLE public.listings ADD CONSTRAINT listings_weekend_price_range CHECK (weekend_price_per_night IS NULL OR weekend_price_per_night BETWEEN 1000 AND 1000000);
COMMENT ON COLUMN public.listings.weekend_price_per_night IS 'Optional nightly rate for Friday and Saturday nights; NULL uses price_per_night.';
CREATE OR REPLACE FUNCTION public.listings_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    IF (NEW.title, NEW.town, NEW.direction, NEW.distance_km, NEW.price_per_night, NEW.weekend_price_per_night, NEW.guests,
        NEW.bedrooms, NEW.area_m2, NEW.min_nights, NEW.amenities, NEW.description, NEW.lat,
        NEW.lng, NEW.photos)
       IS DISTINCT FROM
       (OLD.title, OLD.town, OLD.direction, OLD.distance_km, OLD.price_per_night, OLD.weekend_price_per_night, OLD.guests,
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
$function$;