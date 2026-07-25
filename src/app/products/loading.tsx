export default function ProductsLoading() {
  return (
    <div className="animate-pulse">
      <section className="bg-mist">
        <div className="mx-auto max-w-7xl px-4 py-12 text-center">
          <div className="mx-auto h-9 w-56 rounded bg-line" />
          <div className="mx-auto mt-3 h-3 w-32 rounded bg-line" />
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="mx-auto h-12 max-w-xl rounded bg-mist" />
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-9 w-24 rounded bg-mist" />
          ))}
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>
              <div className="aspect-square w-full bg-mist" />
              <div className="mx-auto mt-4 h-3 w-2/3 rounded bg-mist" />
              <div className="mx-auto mt-2 h-4 w-1/2 rounded bg-mist" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
