import { Link } from "@tanstack/react-router";

type LogoProps = {
  className?: string;
  /** Tailwind sizing for the logo image. Defaults to the compact sidebar size. */
  imgClassName?: string;
};

export function Logo({
  className = "",
  imgClassName = "h-6 w-auto",
}: LogoProps) {
  return (
    <Link to="/dashboard" className={`w-auto ${className}`}>
      <img
        src="/logo-dark.svg"
        alt="Cloudstaff Plan"
        className={`${imgClassName} dark:hidden`}
      />
      <img
        src="/logo-light.svg"
        alt="Cloudstaff Plan"
        className={`hidden ${imgClassName} dark:block`}
      />
    </Link>
  );
}
