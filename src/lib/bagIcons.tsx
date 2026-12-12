import {
  Activity,
  Backpack,
  Briefcase,
  Camera,
  Compass,
  Flame,
  Map,
  Mountain,
  Snowflake,
  Sun,
  Target,
  Tent,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

const BAG_ICONS_MAP: Record<string, ComponentType<LucideProps>> = {
  Backpack,
  Mountain,
  Tent,
  Compass,
  Map,
  Sun,
  Snowflake,
  Briefcase,
  Activity,
  Target,
  Flame,
  Camera,
};

export function BagIcon({
  name,
  ...props
}: Omit<LucideProps, "name"> & { name?: string | null }) {
  const IconComponent = (name ? BAG_ICONS_MAP[name] : undefined) ?? Backpack;
  return <IconComponent {...props} />;
}
