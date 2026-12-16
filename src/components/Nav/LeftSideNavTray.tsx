import Link from "next/link";
import type { SfxType } from "@/util/const";
import { globalBackgroundStyleOpaque } from "@/util/style-const";
import { adminToolsFor, ADMIN_SEAFOAM } from "@/util/admin-tools";

interface IProps {
  sfx: (type: SfxType, forcePlay?: boolean) => void;
  playModesRef: React.RefObject<HTMLDivElement>;
  styles: {
    desktopNavLink: string;
    mobileNavLink: string;
  };
  currentHover: string;
  handleNavClick: (e: React.MouseEvent<HTMLElement>, path: string) => void;
  showPlayModesDropdown: boolean;
  setShowPlayModesDropdown: React.Dispatch<React.SetStateAction<boolean>>;
  /** Admins get a seafoam "Admin" dropdown after About. */
  isAdmin: boolean;
  adminRef: React.RefObject<HTMLDivElement>;
  showAdminDropdown: boolean;
  setShowAdminDropdown: React.Dispatch<React.SetStateAction<boolean>>;
}

export function LeftSideNavTray({ sfx, playModesRef, styles, handleNavClick, showPlayModesDropdown, setShowPlayModesDropdown, currentHover, isAdmin, adminRef, showAdminDropdown, setShowAdminDropdown }: IProps) {
  return <div className="hidden xl:flex flex-row flex-nowrap gap-4 xl:gap-8 overflow-visible px-2 w-full items-center">
    <Link
      href="/"
      className={styles.desktopNavLink}
      onClick={(e) => handleNavClick(e, "/")}
    >
      Home
    </Link>

    {/* Play Modes Dropdown */}
    <div className="relative" ref={playModesRef}>
      <button
        className={`${styles.desktopNavLink} flex items-center justify-center gap-2`}
        onClick={() => {
          setShowPlayModesDropdown((p) => !p);
          sfx("transition");
        }}
      >
        Play Modes
        <svg
          className={`w-4 h-4 lg:w-5 lg:h-5 transition-transform ${
            showPlayModesDropdown ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {showPlayModesDropdown && (
        <div
          className={`z-50 absolute left-0 top-full mt-2 w-48 lg:w-64 p-2 border rounded-lg ${globalBackgroundStyleOpaque}`}
        >
          <Link
            href="/quiz"
            className={`block w-full text-left px-4 py-3 text-lg lg:text-xl
              hover:bg-blue-500/20 hover:border-l-4 hover:border-blue-400 rounded transition-all duration-150 ${currentHover}`}
            onClick={(e) => handleNavClick(e, "/quiz")}
          >
            Quiz
          </Link>
          <Link
            href="/do-you-know-swu"
            className={`block w-full text-left px-4 py-3 text-lg lg:text-xl
              hover:bg-blue-500/20 hover:border-l-4 hover:border-blue-400 rounded transition-all duration-150 ${currentHover}`}
            onClick={(e) => handleNavClick(e, "/do-you-know-swu")}
          >
            DYKSWU?
          </Link>
          <Link
            href="/puzzles"
            className={`block w-full text-left px-4 py-3 text-lg lg:text-xl
              hover:bg-blue-500/20 hover:border-l-4 hover:border-blue-400 rounded transition-all duration-150 ${currentHover}`}
            onClick={(e) => handleNavClick(e, "/puzzles")}
          >
            Puzzles
          </Link>
        </div>
      )}
    </div>
    <Link
      href="/resources"
      className={styles.desktopNavLink}
      onClick={(e) => handleNavClick(e, "/resources")}
    >
      Resources
    </Link>
    <Link
      href="/about"
      className={styles.desktopNavLink}
      onClick={(e) => handleNavClick(e, "/about")}
    >
      About
    </Link>

    {/* Admin dropdown — admins only; seafoam so it stands apart from the player-facing nav */}
    {isAdmin && (
      <div className="relative" ref={adminRef}>
        <button
          className={`${styles.desktopNavLink} flex items-center justify-center gap-2`}
          style={{ color: ADMIN_SEAFOAM, borderColor: `${ADMIN_SEAFOAM}99`, backgroundColor: `${ADMIN_SEAFOAM}1a` }}
          onClick={() => {
            setShowAdminDropdown((p) => !p);
            sfx("transition");
          }}
        >
          Admin
          <svg
            className={`w-4 h-4 lg:w-5 lg:h-5 transition-transform ${showAdminDropdown ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showAdminDropdown && (
          <div
            className={`z-50 absolute left-0 top-full mt-2 w-60 lg:w-72 p-2 border rounded-lg ${globalBackgroundStyleOpaque}`}
            style={{ borderColor: `${ADMIN_SEAFOAM}99` }}
          >
            {adminToolsFor().map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="block w-full text-left px-4 py-3 text-lg lg:text-xl rounded transition-all duration-150 hover:bg-white/10"
                style={{ color: ADMIN_SEAFOAM }}
                onClick={(e) => handleNavClick(e, tool.href)}
              >
                {tool.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    )}
  </div>;
}