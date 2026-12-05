// forks.json: the machine-readable result. No PRD text unless includeSpec.

/**
 * @param {import('../report.js').Report} r
 */
export function renderJson(r) {
  return `${JSON.stringify(
    {
      tool: r.tool,
      version: r.version,
      runId: r.runId,
      spec: { hash: r.spec.hash, lines: r.spec.lines },
      includeSpec: r.includeSpec,
      entropy: r.entropy,
      title: r.title,
      provenance: r.provenance,
      builds: r.builds.map(({ shot, ...b }) => ({ ...b, screenshot: shot ? true : false })),
      forks: r.forks,
      patch: r.patch,
    },
    null,
    2,
  )}\n`;
}
