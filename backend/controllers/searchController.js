import User from "../models/User.js";
import Debate from "../models/Debate.js";
import Result from "../models/Result.js";

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const globalSearch = async (req, res) => {
  try {
    const query =
      typeof req.query.q === "string"
        ? req.query.q.trim()
        : "";

    if (query.length < 2 || query.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Search must contain 2–80 characters",
      });
    }

    const isAdmin = req.user.role === "admin";
    const isStudent = req.user.role === "student";

    if (!isAdmin && !isStudent) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const regex = new RegExp(escapeRegex(query), "i");

    const [students, debates, results] = await Promise.all([
      isAdmin
        ? User.find({
            role: "student",
            $or: [
              { name: regex },
              { studentId: regex },
              { email: regex },
            ],
          })
            .select("name studentId isActive")
            .limit(5)
            .lean()
        : Promise.resolve([]),

      Debate.find({
        topic: regex,
        ...(!isAdmin && {
          participants: req.user._id,
        }),
      })
        .select("topic date status")
        .sort({ date: -1 })
        .limit(5)
        .lean(),

      Result.find({
        topic: regex,
        ...(!isAdmin && {
          "rankings.student": req.user._id,
          publishedAt: { $type: "date" },
        }),
      })
        .select("topic debate debateDate publishedAt winner")
        .sort({ publishedAt: -1 })
        .limit(5)
        .lean(),
    ]);

    res.set("Cache-Control", "private, no-store");

    return res.status(200).json({
      success: true,
      students,
      debates,
      results,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to search",
    });
  }
};