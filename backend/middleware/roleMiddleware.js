const roleMiddleware = (requiredRole) => {
  return (req, res, next) => {
    if (!req.user) {
      console.error(`[Role] No req.user found for ${req.method} ${req.originalUrl}`);
      return res.status(401).json({ message: 'Unauthorized: User info not found in request' });
    }

    if (req.user.role !== requiredRole) {
      console.error(`[Role] Forbidden for ${req.method} ${req.originalUrl}: User role is '${req.user.role}', required is '${requiredRole}'`);
      return res.status(403).json({ message: 'Forbidden: Insufficient privileges' });
    }

    next();
  };
};

module.exports = roleMiddleware;
