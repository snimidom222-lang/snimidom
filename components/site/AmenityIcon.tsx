import { ChefHat, CircleDot, CloudFog, Flame, Thermometer, Trophy, Waves, Wine } from "lucide-react";
import type { LucideProps } from "lucide-react";

import type { AmenityKey } from "@/data/houses";

const ICONS: Record<AmenityKey, React.ComponentType<LucideProps>> = {
  banya: Flame,
  pool: Waves,
  billiards: CircleDot,
  tennis: Trophy,
  hammam: CloudFog,
  sauna: Thermometer,
  banquet: Wine,
  catering: ChefHat,
};

export function AmenityIcon({ amenity, ...props }: { amenity: AmenityKey } & LucideProps) {
  const Icon = ICONS[amenity];
  return <Icon aria-hidden {...props} />;
}
