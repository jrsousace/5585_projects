const MASTER_ORGANIZATION_CONTEXT_KEY = '5585:master:organizationId';
const ORGANIZATION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getActiveSession() {
  try {
    const user = JSON.parse(localStorage.getItem('userData') || 'null');
    const expiresAt = Date.parse(localStorage.getItem('sessionExpiresAt') || '');

    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now() ||
        !user || typeof user !== 'object') {
      clearStoredSession();
      return null;
    }

    return { expiresAt, user };
  } catch {
    clearStoredSession();
    return null;
  }
}

function getMasterOrganizationId(user) {
  if (user?.accessRole !== 'master' || typeof window === 'undefined') return null;

  const requestedId = new URLSearchParams(window.location.search).get('masterOrganizationId');
  if (requestedId !== null) {
    if (!ORGANIZATION_ID_PATTERN.test(requestedId)) {
      sessionStorage.removeItem(MASTER_ORGANIZATION_CONTEXT_KEY);
      return null;
    }
    sessionStorage.setItem(MASTER_ORGANIZATION_CONTEXT_KEY, requestedId);
  }

  const storedId = sessionStorage.getItem(MASTER_ORGANIZATION_CONTEXT_KEY);
  return storedId && ORGANIZATION_ID_PATTERN.test(storedId) ? storedId : null;
}

function masterOrganizationHeaders(user) {
  const organizationId = getMasterOrganizationId(user);
  return organizationId ? { 'X-Master-Organization-Id': organizationId } : {};
}

function clearStoredSession() {
  localStorage.removeItem('sessionExpiresAt');
  localStorage.removeItem('userData');
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(MASTER_ORGANIZATION_CONTEXT_KEY);
  }
}
