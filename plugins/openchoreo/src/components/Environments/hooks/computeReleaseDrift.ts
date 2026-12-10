import { Environment } from './useEnvironmentData';

/** One of the component's own Endpoints that an upstream runs another release of. */
export interface EndpointDrift {
  /** The Endpoint's name. */
  name: string;
  /** The release the upstream runs. */
  releaseName: string;
}

export interface UpstreamDrift {
  envName: string;
  /**
   * The upstream's component release, set only when it differs from this
   * env's. Unset when only the component's Endpoints differ, so there is no
   * ComponentRelease to compare.
   */
  releaseName?: string;
  /** The component's own Endpoints the upstream runs another release of. */
  endpoints?: EndpointDrift[];
}

export interface ReleaseDriftInfo {
  /**
   * True if at least one direct upstream is on a different `releaseName`,
   * or runs another release of one of the component's own Endpoints.
   */
  isBehind: boolean;
  /** Direct upstreams this env is behind. Empty when not behind. */
  aheadUpstreams: UpstreamDrift[];
}

export const NO_DRIFT: ReleaseDriftInfo = {
  isBehind: false,
  aheadUpstreams: [],
};

/**
 * The component's own Endpoints that `upstream` has bound to a release this
 * env doesn't run. Endpoints not deployed upstream don't count.
 */
function endpointDrift(
  upstream: Environment,
  env: Environment,
): EndpointDrift[] {
  const here = env.endpointReleases ?? {};
  return Object.entries(upstream.endpointReleases ?? {})
    .filter(([name, releaseName]) => here[name] !== releaseName)
    .map(([name, releaseName]) => ({ name, releaseName }));
}

/**
 * "Drift" is release equality against direct upstreams: the component's
 * release, and the release of each of its own Endpoints the upstream has
 * deployed. We treat any env whose `promotionTargets` lists this env as an
 * upstream; if any of those upstreams differs, we mark this env as behind.
 * No drift signal when:
 *   - the env has no `releaseName` yet (never deployed)
 *   - the env has no upstreams in the displayed list (root of the
 *     pipeline)
 *   - every upstream runs this env's component and Endpoint releases
 *
 * Mirrors `isAlreadyPromoted` but inverts the relationship: that one asks
 * "has source been promoted to target"; this one asks "is target behind any
 * source".
 */
export function computeReleaseDrift(
  env: Environment,
  allEnvironments: Environment[],
): ReleaseDriftInfo {
  if (!env.deployment.releaseName) {
    return NO_DRIFT;
  }
  const upstreams = allEnvironments.filter(other =>
    (other.promotionTargets ?? []).some(t => t.name === env.name),
  );
  if (upstreams.length === 0) {
    return NO_DRIFT;
  }
  const aheadUpstreams: UpstreamDrift[] = [];
  for (const upstream of upstreams) {
    if (!upstream.deployment.releaseName) continue;
    const releaseDiffers =
      upstream.deployment.releaseName !== env.deployment.releaseName;
    const endpoints = endpointDrift(upstream, env);
    if (!releaseDiffers && endpoints.length === 0) continue;
    aheadUpstreams.push({
      envName: upstream.name,
      ...(releaseDiffers && { releaseName: upstream.deployment.releaseName }),
      ...(endpoints.length > 0 && { endpoints }),
    });
  }
  return {
    isBehind: aheadUpstreams.length > 0,
    aheadUpstreams,
  };
}
