import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  X,
  LoaderCircle,
  MessagesSquare,
  Trophy,
  ArrowRight,
} from "lucide-react";

import { globalSearch } from "../../services/searchService";
import SharedStudentAvatar from "./SharedStudentAvatar";

const emptyResults = {
  students: [],
  debates: [],
  results: [],
};

// Prevent overlapping dialogs
const hasOtherOpenDialog = (currentDialog) => {
  const dialogs = document.querySelectorAll(
    "dialog[open], [role='dialog'], [role='alertdialog']"
  );

  return Array.from(dialogs).some(
    (dialog) =>
      dialog !== currentDialog &&
      dialog.getClientRects().length > 0
  );
};

export default function GlobalSearch({ role }) {
  const navigate = useNavigate();

  const dialogRef = useRef(null);
  const inputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const [data, setData] = useState(emptyResults);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const closeSearch = () => {
    setOpen(false);
    setQuery("");
    setData(emptyResults);
    setError("");
  };

  // ==========================================
  // KEYBOARD SHORTCUT
  // ==========================================

  useEffect(() => {
    const handleKeyDown = (event) => {

      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }

      const isSearchShortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k";

      if (!isSearchShortcut) {
        return;
      }

      // Do not open search over another modal
      if (hasOtherOpenDialog(dialogRef.current)) {
        return;
      }

      event.preventDefault();

      // Focus search input if already open
      if (dialogRef.current?.open) {
        inputRef.current?.focus();
        return;
      }

      setOpen(true);
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, []);

  // ==========================================
  // OPEN / CLOSE MODAL
  // ==========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // ==========================================
  // DEBOUNCED SEARCH
  // ==========================================

  useEffect(() => {
    const value = query.trim();

    if (!open || value.length < 2) {
      setData(emptyResults);
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setError("");
    setData(emptyResults);

    const timer = setTimeout(async () => {
      try {
        const response = await globalSearch(
          value,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setData({
            students: response.students || [],
            debates: response.debates || [],
            results: response.results || [],
          });
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error.response?.data?.message ||
              "Unable to search"
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  // ==========================================
  // SELECT SEARCH RESULT
  // ==========================================

  const handleSelect = (type, item) => {
    const base =
      role === "admin" ? "/admin" : "/student";

    const params = new URLSearchParams({
      q: item.name || item.topic || "",
      focus: String(item._id),
    });

    closeSearch();

    navigate(`${base}/${type}?${params}`);
  };

  const groups = [
    {
      type: "students",
      title: "Students",
      items: data.students,
    },
    {
      type: "debates",
      title: "Debates",
      items: data.debates,
    },
    {
      type: "results",
      title: "Results",
      items: data.results,
    },
  ];

  const total =
    data.students.length +
    data.debates.length +
    data.results.length;

  return (
    <>

      {/* Navbar Search Button */}
      <button
        type="button"
        onClick={() => {
          if (!hasOtherOpenDialog(dialogRef.current)) {
            setOpen(true);
          }
        }}
        aria-label="Global search"
        aria-haspopup="dialog"
        title="Search (Ctrl / Cmd + K)"
        className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-muted hover:bg-background hover:text-primary"
      >

        <Search size={19} />

        <span className="hidden text-sm md:inline">
          Search
        </span>

        <kbd className="hidden rounded border border-border px-1.5 py-1 text-[10px] xl:inline">
          ⌘ K
        </kbd>

      </button>

      {/* Search Modal */}
      <dialog
        ref={dialogRef}
        aria-label="Global search"
        onCancel={(event) => {
          event.preventDefault();
          closeSearch();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeSearch();
          }
        }}
        className="fixed left-1/2 top-[10vh] m-0 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-surface text-heading shadow-2xl backdrop:bg-black/50"
      >

        <div className="flex items-center gap-3 border-b border-border p-4">

          <Search
            size={22}
            className="shrink-0 text-primary"
          />

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) =>
              setQuery(event.target.value)
            }
            maxLength={80}
            aria-label="Search records"
            placeholder="Search anything..."
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />

          <button
            type="button"
            aria-label="Close search"
            onClick={closeSearch}
            className="rounded-lg p-2 text-muted hover:bg-background"
          >
            <X size={20} />
          </button>

        </div>

        {/* Search Results */}
        <div className="max-h-[55vh] overflow-y-auto p-3">

          {query.trim().length < 2 ? (

            <p className="p-8 text-center text-sm text-muted">
              Type at least 2 characters to search.
            </p>

          ) : loading ? (

            <div className="flex justify-center p-8">

              <LoaderCircle
                size={26}
                className="animate-spin text-primary"
              />

            </div>

          ) : error ? (

            <p className="p-8 text-center text-sm text-danger">
              {error}
            </p>

          ) : total === 0 ? (

            <p className="p-8 text-center text-sm text-muted">
              No results found.
            </p>

          ) : (

            groups.map((group) =>
              group.items.length > 0 && (

                <section
                  key={group.type}
                  className="mb-3 last:mb-0"
                >

                  <h3 className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted">
                    {group.title}
                  </h3>

                  {group.items.map((item) => (

                    <button
                      key={item._id}
                      type="button"
                      onClick={() =>
                        handleSelect(group.type, item)
                      }
                      className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-background"
                    >

                      {group.type === "students" ? (

                        <SharedStudentAvatar
                          studentId={item._id}
                          name={item.name}
                          className="h-10 w-10"
                        />

                      ) : (

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">

                          {group.type === "debates" ? (
                            <MessagesSquare size={20} />
                          ) : (
                            <Trophy size={20} />
                          )}

                        </div>

                      )}

                      <div className="min-w-0 flex-1">

                        <p className="truncate text-sm font-semibold">
                          {item.name || item.topic}
                        </p>

                        <p className="mt-1 truncate text-xs capitalize text-muted">

                          {item.studentId ||
                            item.status ||
                            (item.publishedAt
                              ? "Published Result"
                              : "Debate Result")}

                        </p>

                      </div>

                      <ArrowRight
                        size={16}
                        className="shrink-0 text-muted"
                      />

                    </button>

                  ))}

                </section>

              )
            )

          )}

        </div>

        {/* Footer */}
        <div className="border-t border-border px-4 py-3 text-xs text-muted">
          {total} results found · Esc to close
        </div>

      </dialog>

    </>
  );
}