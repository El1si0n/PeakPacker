import { Cloud, CloudRain, CloudSun, Snowflake, Sun, Wind } from "lucide-react";
import type { WeatherType } from "../../types";

export function WeatherIcon({
  weather,
  size = 18,
}: {
  weather?: WeatherType | string | null;
  size?: number;
}) {
  switch (weather) {
    case "CloudSun":
      return <CloudSun size={size} />;
    case "Cloud":
      return <Cloud size={size} />;
    case "CloudRain":
      return <CloudRain size={size} />;
    case "Snowflake":
      return <Snowflake size={size} />;
    case "Wind":
      return <Wind size={size} />;
    case "Sun":
    default:
      return <Sun size={size} />;
  }
}
