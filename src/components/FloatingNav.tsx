import { useState } from "react";
import { Backpack, Box, CheckSquare, Map, Radar, User } from "lucide-react";
import { NavLink } from "react-router-dom";
import { UserMenu } from "./UserMenu";

export function FloatingNav() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navItems = [
    { name: "Inventaire", shortName: "Matos", path: "/", end: true, icon: <Box size={21} /> },
    { name: "Sac", shortName: "Sacs", path: "/sac", end: false, icon: <Backpack size={21} /> },
    { name: "Check-list", shortName: "Liste", path: "/checkpoint", end: true, icon: <CheckSquare size={21} /> },
    { name: "Bivouac", shortName: "Bivouac", path: "/bivouac", end: true, icon: <Map size={21} /> },
    { name: "Achats", shortName: "Achats", path: "/radar", end: true, icon: <Radar size={21} /> },
  ];

  return (
    <>
      <nav
        aria-label="Navigation principale"
        className="fixed z-50 left-1/2 -translate-x-1/2 bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-auto md:top-6 flex items-center gap-2 max-w-[calc(100vw-1rem)] print:hidden"
      >
        <div className="flex items-center gap-1 p-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-color)]/85 backdrop-blur-md shadow-lg">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.end}
              aria-label={item.name}
              title={item.name}
              className={({ isActive }) =>
                `group relative px-2.5 py-2.5 md:p-3 rounded-full flex items-center justify-center transition-all duration-200 ease-out ${
                  isActive
                    ? "bg-[var(--color-primary)] text-white shadow-md shadow-[var(--color-primary)]/25"
                    : "text-[var(--text-muted)] hover:text-[var(--text-color)] hover:bg-[var(--surface-color)]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative z-10 flex-shrink-0">{item.icon}</span>
                  {/* Label visible sur l'onglet actif sur mobile, et au survol/actif sur desktop */}
                  <span
                    className={`overflow-hidden whitespace-nowrap font-semibold text-xs md:text-sm transition-all duration-300 ${
                      isActive
                        ? "max-w-[120px] opacity-100 ml-1.5 mr-0.5"
                        : "max-w-0 opacity-0 mx-0 md:group-hover:max-w-[160px] md:group-hover:opacity-100 md:group-hover:ml-2 md:group-hover:mr-1"
                    }`}
                  >
                    <span className="md:hidden">{item.shortName}</span>
                    <span className="hidden md:inline">{item.name}</span>
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center p-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-color)]/85 backdrop-blur-md shadow-lg">
          <button
            type="button"
            aria-label="Mon Espace"
            title="Mon Espace"
            onClick={() => setIsMenuOpen(true)}
            className={`group relative p-2.5 md:p-3 rounded-full flex items-center justify-center transition-all duration-200 ease-out ${
              isMenuOpen
                ? "bg-[var(--color-primary)] text-white shadow-md shadow-[var(--color-primary)]/25"
                : "text-[var(--text-muted)] hover:text-[var(--text-color)] hover:bg-[var(--surface-color)]"
            }`}
          >
            <span className="relative z-10 flex-shrink-0">
              <User size={21} />
            </span>
            <span
              className={`hidden md:block overflow-hidden whitespace-nowrap transition-all duration-300 font-semibold text-sm ${
                isMenuOpen
                  ? "max-w-[160px] opacity-100 ml-2 mr-1"
                  : "max-w-0 opacity-0 mx-0 group-hover:max-w-[160px] group-hover:opacity-100 group-hover:ml-2 group-hover:mr-1"
              }`}
            >
              Mon Espace
            </span>
          </button>
        </div>
      </nav>
      <UserMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </>
  );
}
