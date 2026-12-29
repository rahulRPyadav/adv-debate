import { useEffect, useRef, useState } from "react";

import {
  X,
  BookOpen,
  LoaderCircle,
  Save,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  createTopic,
  updateTopic,
} from "../../services/debateTopicService";

import {
  topicCategories,
  topicDifficulties,
  formatTopicLabel,
} from "../../utils/debateTopicUtils";

const inputClass =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10";

export default function DebateTopicModal({
  topic,
  onClose,
  onSuccess,
}) {
  const isEdit = Boolean(topic);

  const [form, setForm] = useState({
    title: topic?.title || "",
    description: topic?.description || "",
    category: topic?.category || "general",
    difficulty: topic?.difficulty || "intermediate",
  });

  const [saving, setSaving] = useState(false);

  const actionLock = useRef(false);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () =>
      document.removeEventListener(
        "keydown",
        handleEscape
      );

  }, [saving, onClose]);

  const handleChange = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (actionLock.current) return;

    if (form.title.trim().length < 3) {
      toast.error("Please enter a valid topic");
      return;
    }

    try {
      actionLock.current = true;
      setSaving(true);

      const data = {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      };

      const response = isEdit
        ? await updateTopic(topic._id, data)
        : await createTopic(data);

      toast.success(response.message);

      onSuccess();
      onClose();

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to save topic"
      );
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => !saving && onClose()}
    >

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="topic-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-surface shadow-xl"
      >

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface p-5 sm:p-6">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen size={24} />
            </div>

            <div>
              <h2
                id="topic-modal-title"
                className="text-lg font-bold"
              >
                {isEdit ? "Edit Topic" : "Add Debate Topic"}
              </h2>

              <p className="mt-1 text-xs text-muted">
                Save a reusable debate topic.
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-muted hover:bg-background"
          >
            <X size={22} />
          </button>

        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-5 sm:p-6"
        >

          <div>

            <label
              htmlFor="topic-title"
              className="mb-2 block text-sm font-medium"
            >
              Debate Topic
            </label>

            <input
              id="topic-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Enter debate topic..."
              maxLength={200}
              required
              disabled={saving}
              autoFocus
              className={inputClass}
            />

          </div>

          <div>

            <label
              htmlFor="topic-description"
              className="mb-2 block text-sm font-medium"
            >
              Description
            </label>

            <textarea
              id="topic-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Add background, context or instructions..."
              rows={5}
              maxLength={3000}
              disabled={saving}
              className={`${inputClass} resize-y`}
            />

          </div>

          <div className="grid gap-4 sm:grid-cols-2">

            {/* Category */}
            <div>

              <label
                htmlFor="topic-category"
                className="mb-2 block text-sm font-medium"
              >
                Category
              </label>

              <select
                id="topic-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                disabled={saving}
                className={inputClass}
              >

                {topicCategories.map((category) => (
                  <option key={category} value={category}>
                    {formatTopicLabel(category)}
                  </option>
                ))}

              </select>

            </div>

            {/* Difficulty */}
            <div>

              <label
                htmlFor="topic-difficulty"
                className="mb-2 block text-sm font-medium"
              >
                Difficulty
              </label>

              <select
                id="topic-difficulty"
                name="difficulty"
                value={form.difficulty}
                onChange={handleChange}
                disabled={saving}
                className={inputClass}
              >

                {topicDifficulties.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {formatTopicLabel(difficulty)}
                  </option>
                ))}

              </select>

            </div>

          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-border pt-5">

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-border px-5 py-3 text-sm font-medium hover:bg-background"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >

              {saving ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Save size={17} />
              )}

              {saving
                ? "Saving..."
                : isEdit
                ? "Save Changes"
                : "Add Topic"}

            </button>

          </div>

        </form>

      </section>

    </div>
  );
}