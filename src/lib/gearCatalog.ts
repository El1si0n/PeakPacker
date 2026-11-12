import type { Category } from '../types';

export interface GearPreset {
  name: string;
  brand: string;
  category: Category;
  weight: number;
  price?: number;
}

export const GEAR_PRESETS: GearPreset[] = [
  // Abri
  { name: "Hubba Hubba NX 2", brand: "MSR", category: "Abri", weight: 1720, price: 480 },
  { name: "X-Mid 1", brand: "Durston", category: "Abri", weight: 795, price: 260 },
  { name: "X-Mid 2", brand: "Durston", category: "Abri", weight: 1005, price: 320 },
  { name: "Duplex", brand: "Zpacks", category: "Abri", weight: 525, price: 699 },
  { name: "Hornet OSMO 2P", brand: "NEMO", category: "Abri", weight: 1140, price: 490 },
  { name: "Copper Spur HV UL2", brand: "Big Agnes", category: "Abri", weight: 1420, price: 550 },
  { name: "MT900 Tarp-Tente 1P", brand: "Decathlon", category: "Abri", weight: 920, price: 150 },
  { name: "MT900 Dôme 2P", brand: "Decathlon", category: "Abri", weight: 1950, price: 200 },
  { name: "Cloud Up 2", brand: "Naturehike", category: "Abri", weight: 1730, price: 135 },
  { name: "Samaya 2.0", brand: "Samaya", category: "Abri", weight: 1500, price: 1200 },

  // Couchage
  { name: "NeoAir XLite NXT (Regular)", brand: "Therm-a-Rest", category: "Couchage", weight: 354, price: 230 },
  { name: "NeoAir XTherm NXT (Regular)", brand: "Therm-a-Rest", category: "Couchage", weight: 439, price: 280 },
  { name: "Z Lite Sol (Regular)", brand: "Therm-a-Rest", category: "Couchage", weight: 410, price: 55 },
  { name: "Tensor All-Season Ultralight", brand: "NEMO", category: "Couchage", weight: 400, price: 220 },
  { name: "Ether Light XT Insulated", brand: "Sea to Summit", category: "Couchage", weight: 490, price: 210 },
  { name: "Quilt 350", brand: "Cumulus", category: "Couchage", weight: 600, price: 300 },
  { name: "X-Lite 300", brand: "Cumulus", category: "Couchage", weight: 465, price: 380 },
  { name: "Sac de couchage MT900 0°C Duvet", brand: "Decathlon", category: "Couchage", weight: 945, price: 190 },
  { name: "Oreiller Aeros Ultralight", brand: "Sea to Summit", category: "Couchage", weight: 60, price: 40 },

  // Sac
  { name: "Exos 48", brand: "Osprey", category: "Sac", weight: 1260, price: 240 },
  { name: "Talon 33", brand: "Osprey", category: "Sac", weight: 1100, price: 170 },
  { name: "Atmos AG 65", brand: "Osprey", category: "Sac", weight: 2090, price: 320 },
  { name: "Southwest 55", brand: "Hyperlite", category: "Sac", weight: 902, price: 379 },
  { name: "Kakwa 55", brand: "Durston", category: "Sac", weight: 790, price: 260 },
  { name: "MT900 Ultralight 50L", brand: "Decathlon", category: "Sac", weight: 1300, price: 160 },
  { name: "Baltoro 65", brand: "Gregory", category: "Sac", weight: 2230, price: 350 },

  // Cuisine
  { name: "PocketRocket 2", brand: "MSR", category: "Cuisine", weight: 73, price: 50 },
  { name: "PocketRocket Deluxe", brand: "MSR", category: "Cuisine", weight: 83, price: 85 },
  { name: "Flash", brand: "Jetboil", category: "Cuisine", weight: 371, price: 145 },
  { name: "Stash", brand: "Jetboil", category: "Cuisine", weight: 200, price: 160 },
  { name: "Popote Titane 750ml", brand: "TOAKS", category: "Cuisine", weight: 103, price: 45 },
  { name: "Popote Titane 550ml Ultralight", brand: "TOAKS", category: "Cuisine", weight: 72, price: 38 },
  { name: "Cuillère longue Titane", brand: "TOAKS", category: "Cuisine", weight: 19, price: 12 },
  { name: "Cartouche de gaz 100g (pleine)", brand: "MSR", category: "Cuisine", weight: 210, price: 8 },
  { name: "Cartouche de gaz 230g (pleine)", brand: "MSR", category: "Cuisine", weight: 380, price: 10 },

  // Hydratation
  { name: "BeFree 1.0L", brand: "Katadyn", category: "Hydratation", weight: 63, price: 50 },
  { name: "Gourde filtrante Original 650ml", brand: "ÖKO Europe", category: "Hydratation", weight: 108, price: 39 },
  { name: "Gourde Grand Goulot 1L", brand: "Nalgene", category: "Hydratation", weight: 178, price: 15 },
  { name: "Seeker 2L", brand: "Hydrapak", category: "Hydratation", weight: 76, price: 28 },
  { name: "Peak Series Squeeze 1L", brand: "LifeStraw", category: "Hydratation", weight: 110, price: 45 },

  // Électronique
  { name: "Frontale NU25 UL (400 lm)", brand: "Nitecore", category: "Électronique", weight: 45, price: 42 },
  { name: "Batterie externe NB10000 Gen3", brand: "Nitecore", category: "Électronique", weight: 150, price: 65 },
  { name: "Batterie externe 10000mAh", brand: "INIU", category: "Électronique", weight: 198, price: 22 },
  { name: "Frontale Actik Core (600 lm)", brand: "Petzl", category: "Électronique", weight: 88, price: 70 },
  { name: "Frontale Swift RL (1100 lm)", brand: "Petzl", category: "Électronique", weight: 100, price: 110 },
  { name: "inReach Mini 2", brand: "Garmin", category: "Électronique", weight: 100, price: 350 },
  { name: "Fenix 7 Pro", brand: "Garmin", category: "Électronique", weight: 73, price: 750 },
  { name: "Mini Pump Zero", brand: "FLEXTAIL", category: "Électronique", weight: 34, price: 35 },

  // Vêtements
  { name: "Doudoune MT100 Duvet", brand: "Decathlon", category: "Vêtements", weight: 290, price: 65 },
  { name: "Veste Torrentshell 3L", brand: "Patagonia", category: "Vêtements", weight: 400, price: 200 },
  { name: "Polaire R1 Air Zip-Neck", brand: "Patagonia", category: "Vêtements", weight: 289, price: 140 },
  { name: "Veste Beta AR", brand: "Arc'teryx", category: "Vêtements", weight: 460, price: 600 },
  { name: "Doudoune Microlight Alpine", brand: "Rab", category: "Vêtements", weight: 466, price: 270 },

  // Accessoires
  { name: "Bâtons Distance Carbon Z (paire)", brand: "Black Diamond", category: "Accessoires", weight: 280, price: 170 },
  { name: "Bâtons Trail Back (paire)", brand: "Black Diamond", category: "Accessoires", weight: 484, price: 85 },
  { name: "Chaise Chair Zero", brand: "Helinox", category: "Accessoires", weight: 510, price: 140 },
];
