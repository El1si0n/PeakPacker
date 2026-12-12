export const CATEGORIES = [
  "Sac",
  "Abri",
  "Couchage",
  "Vêtements",
  "Cuisine",
  "Nourriture",
  "Hydratation",
  "Hygiène",
  "Secours",
  "Électronique",
  "Accessoires",
  "Autre",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CURRENCIES = ["€", "$", "£", "CHF"] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface Item {
  id: string;
  name: string;
  category: Category;
  brand?: string | null;
  weight: number;
  price?: number | null;
  currency?: string | null;
  image_url?: string | null;
  url?: string | null;
  quantity: number;
  notes?: string | null;
  user_id?: string;
  created_at?: string;
}

export type ItemDraft = {
  id?: string;
  name: string;
  category: Category;
  brand?: string;
  weight: number;
  price?: number;
  currency?: string;
  image_url?: string;
  url?: string;
  quantity: number;
  notes?: string;
};

export interface PackItem {
  id: string;
  item: Item;
  isConsumable: boolean;
  isWorn: boolean;
  quantity: number;
  assigned_to?: string | null;
}

export interface BagCollaborator {
  user_id: string;
  role: string;
  email?: string | null;
}

export interface PackConfig {
  id: string;
  name: string;
  icon?: string | null;
  user_id?: string;
  invite_token?: string | null;
  items: PackItem[];
  collaborators?: BagCollaborator[];
}

export interface PackMetrics {
  base: number;
  consumable: number;
  worn: number;
  totalOnBack: number;
  skinOutTotal: number;
}

export interface CategoryWeightSlice {
  name: Category;
  value: number;
}

export type TaskCategory = "Général" | "Courses" | "Équipement";

export interface Task {
  id: string;
  user_id?: string;
  text: string;
  category: TaskCategory;
  completed: boolean;
  order_index: number;
}

export interface BagSummaryForChecklist {
  id: string;
  name: string;
  icon?: string | null;
  user_id?: string;
  bag_items: Array<{
    quantity: number;
    assigned_to?: string | null;
    item: { name: string } | null;
  }>;
}

export const BAG_ICON_NAMES = [
  "Backpack",
  "Mountain",
  "Tent",
  "Compass",
  "Map",
  "Sun",
  "Snowflake",
  "Briefcase",
  "Activity",
  "Target",
  "Flame",
  "Camera",
] as const;

export type BagIconName = (typeof BAG_ICON_NAMES)[number];

export const WEATHER_TYPES = ["Sun", "CloudSun", "Cloud", "CloudRain", "Snowflake", "Wind"] as const;
export type WeatherType = (typeof WEATHER_TYPES)[number];

export const WEATHER_LABELS: Record<WeatherType, string> = {
  Sun: "Ensoleillé",
  CloudSun: "Éclaircies",
  Cloud: "Nuageux",
  CloudRain: "Pluie",
  Snowflake: "Neige",
  Wind: "Vent fort",
};

export interface BivouacLog {
  id: string;
  user_id?: string;
  lat: number;
  lng: number;
  title: string;
  date: string;
  rating: number;
  description: string;
  image_url?: string | null;
  companions?: string | null;
  weather?: WeatherType | string | null;
}

export interface SharedPackRecord {
  id: string;
  user_id?: string | null;
  name: string;
  data: PackItem[];
  created_at?: string;
}

export interface UserStats {
  items: number;
  bags: number;
  bivouacs: number;
}

export type InventorySort = "name" | "weight-asc" | "weight-desc" | "price-asc" | "price-desc";
