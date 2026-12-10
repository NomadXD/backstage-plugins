import { Environment } from './useEnvironmentData';

/**
 * Check if source environment has already been promoted to target: the
 * target runs the source's component release and, for each of the
 * component's own Endpoints deployed in the source, the same Endpoint
 * release. A change to an Endpoint alone leaves the target behind, and
 * promoting the component takes the Endpoint's release along with it.
 */
export function isAlreadyPromoted(
  sourceEnv: Environment,
  targetEnvName: string,
  allEnvironments: Environment[],
): boolean {
  const targetEnv = allEnvironments.find(e => e.name === targetEnvName);

  if (!sourceEnv.deployment.releaseName || !targetEnv?.deployment.releaseName) {
    return false;
  }

  if (sourceEnv.deployment.releaseName !== targetEnv.deployment.releaseName) {
    return false;
  }

  const targetEndpoints = targetEnv.endpointReleases ?? {};
  return Object.entries(sourceEnv.endpointReleases ?? {}).every(
    ([endpoint, release]) => targetEndpoints[endpoint] === release,
  );
}
