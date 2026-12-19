import Link from "next/link";

function Logo() {
  return (
    <Link href="/" className="logo" aria-label="GitXRay home">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <rect width="30" height="30" rx="9" fill="#e5631a" />
        <path
          d="M9.5 9.5 L20.5 20.5 M20.5 9.5 L9.5 20.5"
          stroke="#faf4e8"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      GitXRay
    </Link>
  );
}

export default function Nav({ onTry = false }: { onTry?: boolean }) {
  return (
    <nav className="nav">
      <Logo />
      {onTry ? (
        <Link href="/" className="navlink">
          About the project
        </Link>
      ) : (
        <Link href="/try" className="btn small">
          Try GitXRay
        </Link>
      )}
    </nav>
  );
}
