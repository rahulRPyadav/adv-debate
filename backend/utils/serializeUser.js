// Keep authentication responses consistent without exposing password hashes
// or internal session-revocation counters.
export const serializeUser = (user) => {
  const result = {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.studentId,
    profileImage: user.profileImage,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  if (user.role === "admin") {
    result.adminPreferences = {
      defaultDebateDuration: user.adminPreferences?.defaultDebateDuration ?? 30,
      notificationRefreshSeconds: user.adminPreferences?.notificationRefreshSeconds ?? 30,
    };
  }

  return result;
};
