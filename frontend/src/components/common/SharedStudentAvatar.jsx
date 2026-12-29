import { useEffect, useState } from "react";
import api from "../../services/api";

const SharedStudentAvatar = ({
  studentId,
  name = "Student",
  className = "h-10 w-10",
}) => {
  const [result, setResult] = useState({
    id: "",
    photo: "",
  });

  const id = studentId ? String(studentId) : "";

  const photo = result.id === id ? result.photo : "";

  const initials =
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase() || "S";

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    const loadPhoto = async () => {
      try {
        const response = await api.get(
          `/student-photos/${encodeURIComponent(id)}`,
          {
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setResult({
            id,
            photo: response.data?.photo || "",
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({
            id,
            photo: "",
          });
        }
      }
    };

    loadPhoto();

    return () => controller.abort();
  }, [id]);

  return (
    <div
      className={`
        ${className}
        shrink-0
        rounded-full
        overflow-hidden
        bg-indigo-100
        text-indigo-700
        flex
        items-center
        justify-center
        font-semibold
        select-none
      `}
    >
      {photo ? (
        <img
          src={photo}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() =>
            setResult({ id, photo: "" })
          }
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};

export default SharedStudentAvatar;