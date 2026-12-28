import { Component, Suspense } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertCircle,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

function PageLoading() {
  return (
    <div
      role="status"
      className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-sm text-muted"
    >
      <LoaderCircle
        size={28}
        className="animate-spin text-primary"
      />

      Loading page...
    </div>
  );
}

class PageErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("Unable to render page:", error);
  }

  render() {
    if (this.state.failed) {
      return (
        <section
          role="alert"
          className="rounded-2xl border border-border bg-white p-6 text-center sm:p-10"
        >
          <AlertCircle
            size={30}
            className="mx-auto mb-4 text-primary"
          />

          <h2 className="text-lg font-semibold">
            Unable to load this page
          </h2>

          <p className="mt-2 text-sm text-muted">
            Check your connection and reload, or choose
            another page from the menu.
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mx-auto mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            <RefreshCw size={17} />
            Reload page
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}

export default function RouteContent({ children }) {
  const { pathname } = useLocation();

  return (
    <PageErrorBoundary key={pathname}>
      <Suspense fallback={<PageLoading />}>
        {children}
      </Suspense>
    </PageErrorBoundary>
  );
}