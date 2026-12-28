import { Construction } from "lucide-react";

export default function PlaceholderPage({ title }) {
  return (
    <div className="space-y-6">

      <h1 className="text-2xl font-bold">
        {title}
      </h1>

      <div className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

        <div className="mb-5 rounded-2xl bg-[#f8eee7] p-5 text-primary">
          <Construction size={36} />
        </div>

        <h2 className="text-xl font-semibold">
          Coming Soon
        </h2>

        <p className="mt-3 text-sm text-muted">
          The {title} module is under development.
        </p>

      </div>
    </div>
  );
}