import { useRef, useState } from "react";

import {
  SlidersHorizontal,
  GripVertical,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Check,
  X,
  LayoutGrid,
} from "lucide-react";

import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";

// Default dashboard layout
const getDefaultLayout = (widgets) => ({
  order: widgets.map((widget) => widget.id),
  hidden: [],
});

// Validate saved layout
const normalizeLayout = (layout, widgets) => {
  const ids = widgets.map((widget) => widget.id);

  const savedOrder = Array.isArray(layout?.order)
    ? layout.order
    : [];

  const savedHidden = Array.isArray(layout?.hidden)
    ? layout.hidden
    : [];

  const order = [
    ...new Set(
      savedOrder.filter((id) => ids.includes(id))
    ),
  ];

  // Automatically include newly added widgets
  ids.forEach((id) => {
    if (!order.includes(id)) {
      order.push(id);
    }
  });

  return {
    order,
    hidden: [
      ...new Set(
        savedHidden.filter((id) => ids.includes(id))
      ),
    ],
  };
};

// Load saved preferences
const loadLayout = (storageKey, widgets) => {
  try {
    if (!storageKey) {
      return getDefaultLayout(widgets);
    }

    const saved = localStorage.getItem(storageKey);

    return saved
      ? normalizeLayout(JSON.parse(saved), widgets)
      : getDefaultLayout(widgets);
  } catch {
    return getDefaultLayout(widgets);
  }
};

// ==========================================
// DASHBOARD LAYOUT
// ==========================================

function DashboardLayout({ storageKey, widgets }) {
  const [layout, setLayout] = useState(() =>
    loadLayout(storageKey, widgets)
  );

  const [draft, setDraft] = useState(null);

  const draggedWidget = useRef(null);

  const editing = draft !== null;

  const currentLayout = normalizeLayout(
    draft || layout,
    widgets
  );

  const widgetMap = new Map(
    widgets.map((widget) => [widget.id, widget])
  );

  const visibleWidgets = currentLayout.order
    .filter((id) => !currentLayout.hidden.includes(id))
    .map((id) => widgetMap.get(id))
    .filter((widget) => widget && widget.available !== false);

  // Start customization
  const startEditing = () => {
    setDraft(normalizeLayout(layout, widgets));
  };

  // Hide or show widget
  const toggleWidget = (id) => {
    setDraft((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        hidden: previous.hidden.includes(id)
          ? previous.hidden.filter((item) => item !== id)
          : [...previous.hidden, id],
      };
    });
  };

  // Rearrange widgets
  const moveWidget = (id, targetId) => {
    setDraft((previous) => {
      if (!previous || id === targetId) {
        return previous;
      }

      const order = [...previous.order];

      const from = order.indexOf(id);
      const to = order.indexOf(targetId);

      if (from === -1 || to === -1) {
        return previous;
      }

      order.splice(from, 1);
      order.splice(to, 0, id);

      return {
        ...previous,
        order,
      };
    });
  };

  const moveBy = (id, direction) => {
    const index = currentLayout.order.indexOf(id);

    const targetId =
      currentLayout.order[index + direction];

    if (targetId) {
      moveWidget(id, targetId);
    }
  };

  // Save customization
  const saveLayout = () => {
    if (!draft) return;

    const updated = normalizeLayout(draft, widgets);

    setLayout(updated);
    setDraft(null);
    draggedWidget.current = null;

    if (!storageKey) {
      toast.success("Layout updated for this session");
      return;
    }

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(updated)
      );

      toast.success("Dashboard layout saved");
    } catch {
      toast.error(
        "Layout updated, but preferences could not be saved"
      );
    }
  };

  // Cancel changes
  const cancelEditing = () => {
    setDraft(null);
    draggedWidget.current = null;
  };

  // Restore default layout
  const resetLayout = () => {
    setDraft(getDefaultLayout(widgets));
  };

  return (
    <div className="space-y-5">

      {/* Customization Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-2 text-sm text-muted">
          <LayoutGrid size={17} />
          {visibleWidgets.length} visible widgets
        </div>

        {!editing && (
          <button
            type="button"
            onClick={startEditing}
            className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium transition hover:border-primary hover:text-primary"
          >
            <SlidersHorizontal size={17} />

            Customize Dashboard
          </button>
        )}

      </div>

      {/* Customization Panel */}
      {editing && (
        <section className="rounded-2xl border border-primary/30 bg-surface p-4 shadow-sm sm:p-5">

          <div className="flex items-start justify-between gap-3">

            <div>

              <h2 className="flex items-center gap-2 font-semibold">
                <SlidersHorizontal
                  size={19}
                  className="text-primary"
                />

                Customize Dashboard
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-muted">
                Choose visible widgets and rearrange them
                using drag and drop or the arrow buttons.
              </p>

            </div>

            <button
              type="button"
              onClick={cancelEditing}
              aria-label="Cancel customization"
              className="rounded-lg p-2 text-muted hover:bg-background"
            >
              <X size={19} />
            </button>

          </div>

          <div className="mt-5 space-y-2">

            {currentLayout.order.map((id, index) => {
              const widget = widgetMap.get(id);

              const visible =
                !currentLayout.hidden.includes(id);

              return (
                <div
                  key={id}
                  onDragOver={(event) => {
                    if (draggedWidget.current) {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();

                    if (draggedWidget.current) {
                      moveWidget(draggedWidget.current, id);
                    }

                    draggedWidget.current = null;
                  }}
                  className={`flex items-center gap-2 rounded-xl border p-3 transition sm:gap-3 ${
                    visible
                      ? "border-border bg-background"
                      : "border-dashed border-border bg-background opacity-60"
                  }`}
                >

                  {/* Drag Handle */}
                  <span
                    draggable
                    title="Drag to rearrange"
                    aria-hidden="true"
                    onDragStart={(event) => {
                      draggedWidget.current = id;

                      event.dataTransfer.effectAllowed =
                        "move";

                      event.dataTransfer.setData(
                        "text/plain",
                        id
                      );
                    }}
                    onDragEnd={() => {
                      draggedWidget.current = null;
                    }}
                    className="hidden cursor-grab text-muted active:cursor-grabbing sm:block"
                  >
                    <GripVertical size={20} />
                  </span>

                  {/* Visibility */}
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">

                    <input
                      type="checkbox"
                      checked={visible}
                      onChange={() => toggleWidget(id)}
                      className="h-4 w-4 shrink-0 accent-primary"
                    />

                    <span className="min-w-0 text-sm font-medium">
                      {widget.title}

                      {widget.available === false && (
                        <span className="mt-1 block text-xs font-normal text-muted">
                          No data currently available
                        </span>
                      )}
                    </span>

                  </label>

                  {/* Move Up */}
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveBy(id, -1)}
                    aria-label={`Move ${widget.title} up`}
                    className="rounded-lg border border-border p-2 text-muted transition hover:border-primary hover:text-primary disabled:opacity-30"
                  >
                    <ArrowUp size={16} />
                  </button>

                  {/* Move Down */}
                  <button
                    type="button"
                    disabled={
                      index === currentLayout.order.length - 1
                    }
                    onClick={() => moveBy(id, 1)}
                    aria-label={`Move ${widget.title} down`}
                    className="rounded-lg border border-border p-2 text-muted transition hover:border-primary hover:text-primary disabled:opacity-30"
                  >
                    <ArrowDown size={16} />
                  </button>

                </div>
              );
            })}

          </div>

          {/* Footer Actions */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">

            <button
              type="button"
              onClick={resetLayout}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-background hover:text-primary"
            >
              <RotateCcw size={16} />
              Reset to Default
            </button>

            <div className="flex flex-wrap gap-2">

              <button
                type="button"
                onClick={cancelEditing}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-background"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={saveLayout}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                <Check size={17} />
                Save Layout
              </button>

            </div>

          </div>

        </section>
      )}

      {editing && (
        <p className="text-xs font-medium text-primary">
          Live Preview — save your changes to keep this layout.
        </p>
      )}

      {/* Dashboard Widgets */}
      {visibleWidgets.length > 0 ? (

        <div className="grid grid-cols-2 items-start gap-3 md:grid-cols-6 xl:grid-cols-12 xl:gap-5">

          {visibleWidgets.map((widget) => (
            <div
              key={widget.id}
              className={`min-w-0 ${
                widget.className || "col-span-full"
              }`}
            >
              {widget.content}
            </div>
          ))}

        </div>

      ) : (

        <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface p-6 text-center">

          <LayoutGrid
            size={36}
            className="mb-4 text-muted"
          />

          <h3 className="font-semibold">
            No Visible Widgets
          </h3>

          <p className="mt-2 text-sm text-muted">
            Customize your dashboard to display widgets.
          </p>

          {!editing && (
            <button
              type="button"
              onClick={startEditing}
              className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white"
            >
              Customize Dashboard
            </button>
          )}

        </div>

      )}

    </div>
  );
}

// ==========================================
// ACCOUNT-WISE CUSTOMIZATION
// ==========================================

export default function DashboardCustomizer({
  role,
  widgets = [],
}) {
  const { user } = useAuth();

  const accountId =
    user?._id || user?.id || user?.email;

  const storageKey = accountId
    ? `rp-debatehub-dashboard-v1:${role}:${accountId}`
    : null;

  return (
    <DashboardLayout
      key={storageKey || `${role}-session`}
      storageKey={storageKey}
      widgets={widgets}
    />
  );
}