// Demo mode (APP_DEMO=1): the public demo account can be used by anyone, so the actions
// that would lock other visitors out or break the simulator are disabled for it.
const isDemoMode = () => process.env.APP_DEMO === '1';

const demoEmail = () => (process.env.DEMO_EMAIL || 'demo@example.com').toLowerCase();

const isDemoAccount = (user) => isDemoMode() && Boolean(user && user.email === demoEmail());

module.exports = { isDemoMode, demoEmail, isDemoAccount };
