export const getDateKey = (date) => {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const getMonthLabel = (date) => {
  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

export const shiftMonth = (date, amount) => {
  return new Date(
    date.getFullYear(),
    date.getMonth() + amount,
    1
  );
};

export const getCalendarDays = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth();

  const firstDay = new Date(year, month, 1);

  // Monday-first calendar
  const offset = (firstDay.getDay() + 6) % 7;

  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(
      year,
      month,
      1 - offset + index
    );

    return {
      date: day,
      key: getDateKey(day),
      number: day.getDate(),
      isCurrentMonth: day.getMonth() === month,
    };
  });
};

export const getDebateDateKey = (value) => {
  if (typeof value === "string") {
    return value.slice(0, 10);
  }

  return "";
};