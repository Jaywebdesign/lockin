export default function AuthLoading() {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:py-16">
      <div
        aria-busy="true"
        aria-label="Loading"
        className="w-full max-w-md animate-pulse space-y-5 rounded-3xl bg-card/70 p-7 ring-1 ring-border/70"
      >
        <div className="mx-auto h-7 w-40 rounded-full bg-muted" />
        <div className="h-4 w-56 rounded-full bg-muted/80" />
        <div className="h-11 rounded-xl bg-muted/70" />
        <div className="h-11 rounded-xl bg-muted/70" />
        <div className="h-11 rounded-full bg-muted" />
      </div>
    </div>
  );
}
