import {
  endpointOwnFields,
  endpointReleaseChanges,
  endpointTypeLabel,
  endpointTypeTemplateChanged,
} from './endpointReleaseDiff';

const release = (spec: Record<string, unknown>) => ({
  metadata: { name: 'r' },
  spec,
});

const grpcType = (template: unknown) => ({
  kind: 'ClusterEndpointType',
  name: 'grpc',
  spec: template,
});

describe('endpointReleaseChanges', () => {
  it('lists the Endpoints the source runs another release of', () => {
    expect(
      endpointReleaseChanges(
        { 'tp-grpc-grpc': 'g2', 'tp-grpc-admin': 'a1' },
        { 'tp-grpc-grpc': 'g1', 'tp-grpc-admin': 'a1' },
      ),
    ).toEqual([{ name: 'tp-grpc-grpc', fromRelease: 'g1', toRelease: 'g2' }]);
  });

  it('marks an Endpoint the target has not deployed as having no release there', () => {
    expect(endpointReleaseChanges({ 'tp-grpc-grpc': 'g2' }, {})).toEqual([
      { name: 'tp-grpc-grpc', toRelease: 'g2' },
    ]);
  });

  it('ignores Endpoints the source has not deployed', () => {
    expect(endpointReleaseChanges({}, { 'tp-grpc-grpc': 'g1' })).toEqual([]);
    expect(endpointReleaseChanges(undefined, undefined)).toEqual([]);
  });
});

describe('endpointOwnFields', () => {
  it("keeps the Endpoint's own fields and names its type without the template", () => {
    expect(
      endpointOwnFields(
        release({
          owner: { projectName: 'tp-image', endpointName: 'tp-grpc-grpc' },
          endpointType: grpcType({ resources: [{ id: 'route' }] }),
          visibility: ['project', 'external'],
          backendRefs: [{ name: 'tp-grpc-grpc', weight: 1 }],
          parameters: { cors: true },
        }),
      ),
    ).toEqual({
      endpointType: 'ClusterEndpointType/grpc',
      visibility: ['project', 'external'],
      backendRefs: [{ name: 'tp-grpc-grpc', weight: 1 }],
      parameters: { cors: true },
    });
  });
});

describe('endpointTypeTemplateChanged', () => {
  it('tells a template edit apart from an unchanged template', () => {
    const before = release({ endpointType: grpcType({ v: 1 }) });
    const after = release({ endpointType: grpcType({ v: 2 }) });
    expect(endpointTypeTemplateChanged(before, after)).toBe(true);
    expect(endpointTypeTemplateChanged(before, before)).toBe(false);
  });

  it('labels the type for messages', () => {
    expect(endpointTypeLabel(release({ endpointType: grpcType({}) }))).toBe(
      'ClusterEndpointType grpc',
    );
  });
});
