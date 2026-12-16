// Allow access only when the user has an active admin login session
function requireAdmin(req, res, next) {
    if (!req.session || !req.session.isAdmin) {
        return res.status(401).json({ message: "Please log in as admin." });
    }
    // Continue to the protected route handler
    next();
}

module.exports = requireAdmin;