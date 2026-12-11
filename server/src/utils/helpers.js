/** Escapes user input before using it inside a RegExp (prevents regex injection). */
export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Normalises page/limit query values into skip/limit for Mongo. */
export const paginate = ({ page = 1, limit = 10 }) => {
  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(50, Math.max(1, Number(limit) || 10));
  return { page: p, limit: l, skip: (p - 1) * l };
};

/** Builds the standard paginated response body. */
export const paginated = (data, total, page, limit) => ({
  success: true,
  data,
  total,
  page,
  pages: Math.max(1, Math.ceil(total / limit)),
});

/** Strips sensitive fields before sending a user to the client. */
export const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl || '',
  isBlocked: user.isBlocked,
  createdAt: user.createdAt,
});
