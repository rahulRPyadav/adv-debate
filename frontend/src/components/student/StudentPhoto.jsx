import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Camera,
  Trash2,
  LoaderCircle,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../../services/api";

const PhotoContext = createContext(null);

const PHOTO_URL = "/student/profile-photo";
const MAX_BYTES = 64 * 1024;
const PREFIX = "data:image/jpeg;base64,";

// ==========================================
// PHOTO PROVIDER
// ==========================================

export function StudentPhotoProvider({ children }) {
  const [photo, setPhoto] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const locked = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    api.get(PHOTO_URL, {
      signal: controller.signal,
    })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setPhoto(data.photo || "");
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(
            error.response?.data?.message ||
              "Unable to load profile photo"
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [revision]);

  const mutate = async (request) => {
    if (locked.current || loading) return;

    locked.current = true;
    setSaving(true);

    try {
      const { data } = await request();

      setPhoto(data.photo || "");
      setError("");

      toast.success(data.message);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to update photo"
      );

    } finally {
      locked.current = false;
      setSaving(false);
    }
  };

  return (
    <PhotoContext.Provider
      value={{
        photo,
        loading,
        saving,
        error,

        retry: () =>
          setRevision((value) => value + 1),

        savePhoto: (image) =>
          mutate(() =>
            api.patch(PHOTO_URL, { photo: image })
          ),

        removePhoto: () =>
          mutate(() => api.delete(PHOTO_URL)),
      }}
    >
      {children}
    </PhotoContext.Provider>
  );
}

function useStudentPhoto() {
  const context = useContext(PhotoContext);

  if (!context) {
    throw new Error("StudentPhotoProvider is missing");
  }

  return context;
}

// ==========================================
// STUDENT AVATAR
// ==========================================

export function StudentAvatar({
  name,
  className = "h-10 w-10",
}) {
  const { photo } = useStudentPhoto();

  const [brokenPhoto, setBrokenPhoto] = useState("");

  return (
    <div
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f8eee7] font-bold text-primary ${className}`}
    >
      {photo && photo !== brokenPhoto ? (
        <img
          src={photo}
          alt=""
          onError={() => setBrokenPhoto(photo)}
          className="h-full w-full object-cover"
        />
      ) : (
        name?.charAt(0)?.toUpperCase() || "S"
      )}
    </div>
  );
}

// ==========================================
// PREPARE AND COMPRESS IMAGE
// ==========================================

async function preparePhoto(file) {
  if (
    ![
      "image/jpeg",
      "image/png",
      "image/webp",
    ].includes(file.type)
  ) {
    throw new Error("Choose a JPG, PNG or WebP image");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 8 MB");
  }

  const url = URL.createObjectURL(file);

  try {
    const image = new Image();

    await new Promise((resolve, reject) => {
      image.onload = resolve;

      image.onerror = () =>
        reject(new Error("Unable to open this image"));

      image.src = url;
    });

    const width = image.naturalWidth;
    const height = image.naturalHeight;

    if (
      !width ||
      !height ||
      width * height > 24_000_000
    ) {
      throw new Error("Choose a smaller image");
    }

    const canvas = document.createElement("canvas");

    canvas.width = 320;
    canvas.height = 320;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Image processing is unavailable");
    }

    const size = Math.min(width, height);

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, 320, 320);

    context.drawImage(
      image,
      (width - size) / 2,
      (height - size) / 2,
      size,
      size,
      0,
      0,
      320,
      320
    );

    for (const quality of [0.85, 0.7, 0.55, 0.4, 0.3]) {
      const result = canvas.toDataURL(
        "image/jpeg",
        quality
      );

      if (
        result.startsWith(PREFIX) &&
        atob(result.slice(PREFIX.length)).length <=
          MAX_BYTES
      ) {
        return result;
      }
    }

    throw new Error("Unable to compress the image");

  } finally {
    URL.revokeObjectURL(url);
  }
}

// ==========================================
// PROFILE PHOTO EDITOR
// ==========================================

export function ProfilePhotoEditor({ name }) {
  const {
    photo,
    loading,
    saving,
    error,
    retry,
    savePhoto,
    removePhoto,
  } = useStudentPhoto();

  const [preparing, setPreparing] = useState(false);

  const input = useRef(null);
  const processing = useRef(false);

  const busy = loading || saving || preparing;

  const onSelect = async (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || busy || processing.current) return;

    processing.current = true;
    setPreparing(true);

    try {
      const image = await preparePhoto(file);

      await savePhoto(image);

    } catch (error) {
      toast.error(
        error.message || "Unable to process image"
      );

    } finally {
      setPreparing(false);
      processing.current = false;
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">

      <StudentAvatar
        name={name}
        className="h-24 w-24 text-3xl"
      />

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onSelect}
        className="hidden"
      />

      <div className="flex flex-wrap justify-center gap-2">

        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {saving || preparing ? (
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
          ) : (
            <Camera size={17} />
          )}

          {preparing
            ? "Preparing..."
            : saving
            ? "Saving..."
            : photo
            ? "Change photo"
            : "Upload photo"}

        </button>

        {photo && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm("Remove your profile photo?")
              ) {
                removePhoto();
              }
            }}
            className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-danger hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 size={17} />
            Remove
          </button>
        )}

      </div>

      {loading && (
        <p className="text-xs text-muted">
          Loading photo...
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}{" "}

          <button
            type="button"
            onClick={retry}
            disabled={busy}
            className="font-semibold underline"
          >
            Retry
          </button>
        </p>
      )}

      <p className="text-xs text-muted">
        JPG, PNG or WebP · Maximum 8 MB
      </p>

    </div>
  );
}