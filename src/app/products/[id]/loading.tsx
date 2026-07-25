export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-10">
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="aspect-square w-full bg-mist" />
          <div className="mt-3 grid grid-cols-5 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-square bg-mist" />
            ))}
          </div>
        </div>
        <div>
          <div className="h-7 w-40 bg-mist" />
          <div className="mt-4 h-10 w-3/4 rounded bg-mist" />
          <div className="mt-3 h-4 w-1/3 rounded bg-mist" />
          <div className="mt-6 h-8 w-32 rounded bg-mist" />
          <div className="mt-6 space-y-2 border-t border-line pt-4">
            <div className="h-4 w-2/3 rounded bg-mist" />
            <div className="h-4 w-1/2 rounded bg-mist" />
            <div className="h-4 w-3/5 rounded bg-mist" />
          </div>
          <div className="mt-8 h-14 w-full bg-mist" />
          <div className="mt-8 h-20 w-full border border-line bg-mist" />
        </div>
      </div>
    </div>
  );
}
