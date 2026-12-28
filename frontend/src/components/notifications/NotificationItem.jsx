import {
  Bell,
  MessagesSquare,
  Users,
  CalendarCheck,
  ClipboardCheck,
  Trophy,
  Megaphone,
  Info,
  Check,
  Trash2,
} from "lucide-react";

const types = {
  debate: { label: "Debate", icon: MessagesSquare, style: "bg-[#f8eee7] text-primary" },
  team: { label: "Team", icon: Users, style: "bg-blue-50 text-blue-700" },
  attendance: { label: "Attendance", icon: CalendarCheck, style: "bg-emerald-50 text-emerald-700" },
  evaluation: { label: "Evaluation", icon: ClipboardCheck, style: "bg-violet-50 text-violet-700" },
  result: { label: "Result", icon: Trophy, style: "bg-amber-50 text-amber-700" },
  announcement: { label: "Announcement", icon: Megaphone, style: "bg-[#f8eee7] text-primary" },
  system: { label: "System", icon: Info, style: "bg-stone-100 text-stone-600" },
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

export default function NotificationItem({
  notification,
  compact = false,
  disabled = false,
  onRead,
  onDelete,
}) {
  const type = types[notification.type] || {
    label: "Notification",
    icon: Bell,
    style: "bg-stone-100 text-muted",
  };
  const Icon = type.icon;
  const unread = !notification.isRead;

  return (
    <article
      className={`flex min-w-0 items-start gap-3 border-b border-border last:border-b-0 ${compact ? "px-4 py-3" : "px-4 py-5 sm:px-6"} ${unread ? "bg-[#fcf9f6]" : "bg-white"}`}
    >
      <div className={`flex shrink-0 items-center justify-center rounded-xl ${compact ? "h-9 w-9" : "h-11 w-11"} ${type.style}`}>
        <Icon size={compact ? 17 : 20} aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[11px] font-medium text-muted">{type.label}</span>
          {unread && (
            <span className="flex items-center gap-1 text-[11px] font-semibold text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              New
            </span>
          )}
        </div>
        <h3 className={`mt-0.5 break-words text-sm leading-5 ${unread ? "font-bold" : "font-medium"}`}>
          {notification.title}
        </h3>
        <p className={`mt-1 break-words text-sm leading-6 text-muted ${compact ? "line-clamp-2" : "whitespace-pre-wrap"}`}>
          {notification.message}
        </p>
        <p className="mt-2 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted">
          {notification.sender?.name && <span>{notification.sender.name}</span>}
          {notification.sender?.name && notification.createdAt && <span aria-hidden="true">·</span>}
          {notification.createdAt && <time dateTime={notification.createdAt}>{formatDate(notification.createdAt)}</time>}
        </p>
      </div>

      <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
        {unread && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRead(notification._id)}
            title="Mark as read"
            aria-label={`Mark "${notification.title}" as read`}
            className="rounded-lg p-2 text-muted hover:bg-stone-100 hover:text-success focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
          >
            <Check size={17} aria-hidden="true" />
          </button>
        )}
        {!compact && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDelete(notification._id)}
            title="Delete notification"
            aria-label={`Delete "${notification.title}"`}
            className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-danger focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
          >
            <Trash2 size={17} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}
