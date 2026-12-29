import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  ArrowRight,
} from "lucide-react";

import {
  getDateKey,
  getMonthLabel,
  shiftMonth,
  getCalendarDays,
  getDebateDateKey,
} from "../../utils/calendarUtils";

const weekdays = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

const statusStyles = {
  upcoming: {
    dot: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700",
  },
  ongoing: {
    dot: "bg-orange-500",
    badge: "bg-orange-50 text-orange-700",
  },
  completed: {
    dot: "bg-green-500",
    badge: "bg-green-50 text-green-700",
  },
  cancelled: {
    dot: "bg-red-500",
    badge: "bg-red-50 text-red-700",
  },
};

const defaultStatus = {
  dot: "bg-stone-400",
  badge: "bg-background text-muted",
};

const formatTime = (time) => {
  const match = /^(\d{2}):(\d{2})/.exec(time || "");

  if (!match) return "Time not available";

  return new Date(
    2000,
    0,
    1,
    Number(match[1]),
    Number(match[2])
  ).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

export default function DebateCalendar({
  debates = [],
  role,
}) {
  const navigate = useNavigate();

  const [month, setMonth] = useState(() => new Date());

  const [selectedDate, setSelectedDate] = useState(
    () => getDateKey(new Date())
  );

  const today = getDateKey(new Date());

  const days = getCalendarDays(month);

  // Group debates by date
  const debatesByDate = useMemo(() => {
    const grouped = {};

    debates.forEach((debate) => {
      const key = getDebateDateKey(debate.date);

      if (!key) return;

      if (!grouped[key]) {
        grouped[key] = [];
      }

      grouped[key].push(debate);
    });

    Object.values(grouped).forEach((items) => {
      items.sort((a, b) =>
        (a.time || "").localeCompare(b.time || "")
      );
    });

    return grouped;
  }, [debates]);

  const selectedDebates =
    debatesByDate[selectedDate] || [];

  const selectedDateLabel = new Date(
    `${selectedDate}T00:00:00`
  ).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const changeMonth = (amount) => {
    const nextMonth = shiftMonth(month, amount);

    setMonth(nextMonth);
    setSelectedDate(getDateKey(nextMonth));
  };

  const goToToday = () => {
    const now = new Date();

    setMonth(now);
    setSelectedDate(getDateKey(now));
  };

  const selectDay = (day) => {
    setSelectedDate(day.key);

    if (!day.isCurrentMonth) {
      setMonth(day.date);
    }
  };

  const openDebate = (debate) => {
    const params = new URLSearchParams({
      q: debate.topic,
      focus: String(debate._id),
    });

    const base = role === "admin"
      ? "/admin"
      : "/student";

    navigate(`${base}/debates?${params}`);
  };

  return (
    <div className="space-y-6">

      {/* Calendar */}
      <section className="rounded-2xl border border-border bg-surface p-3 sm:p-5">

        {/* Calendar Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

          <h2 className="text-lg font-bold">
            {getMonthLabel(month)}
          </h2>

          <div className="flex items-center gap-2">

            <button
              type="button"
              aria-label="Previous month"
              onClick={() => changeMonth(-1)}
              className="rounded-lg border border-border p-2 text-muted hover:bg-background"
            >
              <ChevronLeft size={19} />
            </button>

            <button
              type="button"
              onClick={goToToday}
              className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-primary hover:bg-background"
            >
              Today
            </button>

            <button
              type="button"
              aria-label="Next month"
              onClick={() => changeMonth(1)}
              className="rounded-lg border border-border p-2 text-muted hover:bg-background"
            >
              <ChevronRight size={19} />
            </button>

          </div>

        </div>

        {/* Weekdays */}
        <div className="mb-2 grid grid-cols-7 gap-1 sm:gap-2">

          {weekdays.map((day) => (

            <div
              key={day}
              className="py-2 text-center text-[11px] font-semibold text-muted sm:text-xs"
            >
              {day}
            </div>

          ))}

        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">

          {days.map((day) => {
            const dayDebates =
              debatesByDate[day.key] || [];

            const isSelected =
              day.key === selectedDate;

            const isToday =
              day.key === today;

            return (
              <button
                key={day.key}
                type="button"
                onClick={() => selectDay(day)}
                aria-pressed={isSelected}
                aria-label={`${day.key}, ${dayDebates.length} debates`}
                className={`flex min-h-[65px] min-w-0 flex-col items-center gap-1 overflow-hidden rounded-lg border p-1 text-left transition sm:min-h-[100px] sm:items-start sm:p-2 ${
                  isSelected
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:border-primary"
                } ${
                  !day.isCurrentMonth
                    ? "opacity-50"
                    : ""
                }`}
              >

                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    isToday
                      ? "bg-primary text-white"
                      : "text-heading"
                  }`}
                >
                  {day.number}
                </span>

                {/* Mobile indicators */}
                <div className="flex flex-wrap justify-center gap-1 sm:hidden">

                  {dayDebates.slice(0, 3).map((debate) => (
                    <span
                      key={debate._id}
                      className={`h-1.5 w-1.5 rounded-full ${
                        (statusStyles[debate.status] ||
                          defaultStatus).dot
                      }`}
                    />
                  ))}

                </div>

                {/* Desktop event names */}
                <div className="hidden w-full min-w-0 space-y-1 sm:block">

                  {dayDebates.slice(0, 2).map((debate) => (

                    <div
                      key={debate._id}
                      className={`truncate rounded px-1.5 py-1 text-[10px] font-medium ${
                        (statusStyles[debate.status] ||
                          defaultStatus).badge
                      }`}
                    >
                      {debate.topic}
                    </div>

                  ))}

                </div>

                {dayDebates.length > 2 && (
                  <span className="text-[10px] text-muted">
                    +{dayDebates.length - 2} more
                  </span>
                )}

              </button>
            );
          })}

        </div>

        {/* Legend */}
        <div className="mt-5 flex flex-wrap gap-4 border-t border-border pt-4">

          {Object.entries(statusStyles).map(
            ([status, style]) => (

              <div
                key={status}
                className="flex items-center gap-2 text-xs capitalize text-muted"
              >
                <span
                  className={`h-2 w-2 rounded-full ${style.dot}`}
                />

                {status}
              </div>

            )
          )}

        </div>

      </section>

      {/* Selected Date Events */}
      <section className="rounded-2xl border border-border bg-surface p-5">

        <div className="flex items-center gap-3">

          <CalendarDays
            size={23}
            className="shrink-0 text-primary"
          />

          <div>
            <h2 className="font-semibold">
              {selectedDateLabel}
            </h2>

            <p className="mt-1 text-xs text-muted">
              {selectedDebates.length} scheduled debates
            </p>
          </div>

        </div>

        <div className="mt-5 space-y-3">

          {selectedDebates.length ? (

            selectedDebates.map((debate) => (

              <button
                key={debate._id}
                type="button"
                onClick={() => openDebate(debate)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-background p-4 text-left hover:border-primary"
              >

                <span
                  className={`h-3 w-3 shrink-0 rounded-full ${
                    (statusStyles[debate.status] ||
                      defaultStatus).dot
                  }`}
                />

                <div className="min-w-0 flex-1">

                  <p className="break-words text-sm font-semibold">
                    {debate.topic}
                  </p>

                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Clock size={14} />
                    {formatTime(debate.time)}
                    · {debate.duration} min
                  </p>

                </div>

                <span
                  className={`hidden rounded-lg px-2 py-1 text-xs capitalize sm:inline ${
                    (statusStyles[debate.status] ||
                      defaultStatus).badge
                  }`}
                >
                  {debate.status}
                </span>

                <ArrowRight
                  size={18}
                  className="shrink-0 text-muted"
                />

              </button>

            ))

          ) : (

            <div className="rounded-xl bg-background p-8 text-center text-sm text-muted">
              No debates scheduled for this date.
            </div>

          )}

        </div>

      </section>

    </div>
  );
}