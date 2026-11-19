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

function loginUrlForCurrentPage() {
  const allowedPaths = new Set(['/admin', '/financas', '/kitchen']);
  const currentUrl = new URL(window.location.href);
  if (!allowedPaths.has(currentUrl.pathname)) return '/login';

  const destination = new URLSearchParams({ next: currentUrl.pathname });
  const organizationId = currentUrl.searchParams.get('masterOrganizationId');
  if (organizationId && ORGANIZATION_ID_PATTERN.test(organizationId)) {
    destination.set('next', `${currentUrl.pathname}?masterOrganizationId=${organizationId}`);
  }
  return `/login?${destination.toString()}`;
}

function resolvePostLoginPath(requestedPath) {
  let destination;
  try {
    destination = new URL(requestedPath || '/', window.location.origin);
  } catch {
    return '/';
  }

  const allowedPaths = new Set(['/admin', '/financas', '/kitchen']);
  if (destination.origin !== window.location.origin ||
      !allowedPaths.has(destination.pathname)) {
    return '/';
  }

  const masterOrganizationId = destination.searchParams.get('masterOrganizationId');
  if (!masterOrganizationId || !ORGANIZATION_ID_PATTERN.test(masterOrganizationId)) {
    return destination.pathname;
  }
  const query = new URLSearchParams({ masterOrganizationId });
  return `${destination.pathname}?${query.toString()}`;
}

function clearStoredSession() {
  localStorage.removeItem('sessionExpiresAt');
  localStorage.removeItem('userData');
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(MASTER_ORGANIZATION_CONTEXT_KEY);
  }
}
