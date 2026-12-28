export default function StatCard({
  title,
  value,
  icon: Icon,
  description,
}) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm transition hover:shadow-md">

      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#f8eee7] text-primary">
        <Icon size={22} />
      </div>

      <p className="text-sm font-medium text-muted">
        {title}
      </p>

      <h3 className="mt-2 text-3xl font-bold tracking-tight text-heading">
        {value}
      </h3>

      <p className="mt-2 text-xs text-muted">
        {description}
      </p>

    </div>
  );
}