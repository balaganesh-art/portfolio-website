/**
 * Prevents browsers and proxies from caching private auth or admin API responses.
 */
function noStore(req, res, next) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    next();
}

module.exports = noStore;
