export default function RootLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <span className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-brand-500" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-ink-faint">
          Loading
        </span>
      </div>
    </div>
  );
}
