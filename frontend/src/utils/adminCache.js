// In-memory cache for admin pages so switching between Members, Analytics,
// and Activity Log renders immediately without a loading skeleton flash.
export const adminCache = {
  members: null,
  membersSyncedAt: null,
  analytics: null,
  logs: null,
  pushRegistered: false
};
