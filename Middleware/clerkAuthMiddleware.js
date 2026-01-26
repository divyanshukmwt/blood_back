const { Clerk } = require('@clerk/clerk-sdk-node');

const clerk = new Clerk({ secretKey: process.env.CLERK_SECRET_KEY });

module.exports = async function clerkAuth(req, res, next) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ msg: 'Missing Clerk token' });
  const token = auth.replace('Bearer ', '');
  try {
    // NOTE: SDK verify API may vary by version. If this throws, adjust to the SDK's verify method.
    if (!clerk || typeof clerk.verifyToken !== 'function') {
      console.warn('Clerk SDK verifyToken not found; ensure correct SDK version');
      return res.status(501).json({ msg: 'Clerk verification not configured on server' });
    }
    const payload = await clerk.verifyToken(token);
    req.clerk = payload;
    next();
  } catch (err) {
    console.error('Clerk verification failed:', err.message || err);
    return res.status(401).json({ msg: 'Invalid Clerk token' });
  }
};
