/**
 * One of the component's own Endpoints whose release differs between two
 * environments: the one a promotion or a drift check compares.
 */
export interface EndpointReleaseChange {
  /** The Endpoint's name. */
  name: string;
  /** The release the environment behind runs; unset when it has none. */
  fromRelease?: string;
  /** The release the environment ahead runs. */
  toRelease: string;
}

/**
 * The Endpoints the environment ahead (`source`) runs another release of
 * than the environment behind (`target`), by Endpoint name. Endpoints not
 * deployed in the source don't count, as for the promotion they're shown for.
 */
export function endpointReleaseChanges(
  source: Record<string, string> | undefined,
  target: Record<string, string> | undefined,
): EndpointReleaseChange[] {
  const here = target ?? {};
  return Object.entries(source ?? {})
    .filter(([name, release]) => here[name] !== release)
    .map(([name, release]) => ({
      name,
      ...(here[name] && { fromRelease: here[name] }),
      toRelease: release,
    }));
}

type Spec = Record<string, unknown> & {
  endpointType?: { kind?: string; name?: string; spec?: unknown };
};

const specOf = (release: Record<string, unknown> | undefined): Spec =>
  ((release?.spec as Spec | undefined) ?? {}) as Spec;

/**
 * The fields of an EndpointRelease a developer sets on the Endpoint: its
 * type by reference, visibility, backends, schema and parameters. The
 * EndpointType template frozen on the release is left out; see
 * `endpointTypeTemplateChanged`.
 */
export function endpointOwnFields(
  release: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const spec = specOf(release);
  const type = spec.endpointType;
  return {
    ...(type && {
      endpointType: [type.kind, type.name].filter(Boolean).join('/'),
    }),
    ...(spec.visibility !== undefined && { visibility: spec.visibility }),
    ...(spec.backendRefs !== undefined && { backendRefs: spec.backendRefs }),
    ...(spec.schema !== undefined && { schema: spec.schema }),
    ...(spec.parameters !== undefined && { parameters: spec.parameters }),
  };
}

/**
 * Whether the EndpointType template frozen on two releases differs, which
 * the Endpoint's own fields don't show: an edit to the type cuts a new
 * release of every Endpoint of that type.
 */
export function endpointTypeTemplateChanged(
  a: Record<string, unknown> | undefined,
  b: Record<string, unknown> | undefined,
): boolean {
  return (
    JSON.stringify(specOf(a).endpointType?.spec ?? null) !==
    JSON.stringify(specOf(b).endpointType?.spec ?? null)
  );
}

/** The type an EndpointRelease was cut from, as `Kind name`, for messages. */
export function endpointTypeLabel(
  release: Record<string, unknown> | undefined,
): string {
  const type = specOf(release).endpointType;
  return [type?.kind, type?.name].filter(Boolean).join(' ') || 'EndpointType';
}
