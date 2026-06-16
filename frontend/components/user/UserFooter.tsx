const FOOTER_LINKS = ['Support', 'System Status', 'University Policy'];

export default function UserFooter() {
  return (
    <footer className="border-t border-slate-200 bg-surface px-6 py-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-ink-muted">
        <p>
          <span className="font-bold text-ink">DinusPark</span>
          <span className="mx-2">©</span>
          2026 Smart Campus
        </p>
        <nav className="flex items-center gap-5">
          {FOOTER_LINKS.map((label) => (
            <span key={label} className="hover:text-ink transition-colors cursor-pointer">
              {label}
            </span>
          ))}
        </nav>
      </div>
    </footer>
  );
}
