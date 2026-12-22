import { execFileSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import YAML from "yaml";

const scripts = fileURLToPath(new URL("../../refactor-common-configmaps/", import.meta.url));

describe("common ConfigMap migration policy", () => {
  let root: string;
  const reports = "reports/refactor-common-configmaps";
  const mappingFile = `${reports}/task-3-mapping-common-values-dev.json`;
  const valuesFile = "commons/dev/values-commons.yaml";

  function write(file: string, value: string): void {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, value);
  }

  function read(file: string): string {
    return fs.readFileSync(path.join(root, file), "utf8");
  }

  function report(file: string): Array<Record<string, string | number>> {
    return JSON.parse(read(`${reports}/${file}`));
  }

  function run(task: string, ...args: string[]) {
    return spawnSync(process.execPath, [
      path.join(scripts, "dist", `${task}.js`), "--root", root,
      ...(task === "task0-compare-environments" ? [] : ["--env", "dev"]), ...args,
    ], { encoding: "utf8" });
  }

  function succeed(task: string, ...args: string[]): void {
    const result = run(task, ...args);
    expect(result.status, result.stderr + result.stdout).toBe(0);
  }

  function map(entries: Array<[string, string, number]>): void {
    write(`${reports}/task-2-classify-common-configmaps-dev.json`, JSON.stringify(entries.map(
      ([key, classification, count]) => ({
        environment: "dev",
        configMap: "common-runtime",
        key,
        sourceFile: "commons/dev/configmaps/runtime.yaml",
        classification,
        classificationReason: `Historical classification: ${classification}`,
        distinctWorkloadCount: count,
      }),
    )));
    succeed("task3-build-mapping");
  }

  beforeAll(() => {
    execFileSync("npm", ["run", "build"], { cwd: scripts, stdio: "pipe" });
  });

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "common-configmaps-test-"));
    write("commons/dev/configmaps/runtime.yaml", YAML.stringify({
      apiVersion: "v1",
      kind: "ConfigMap",
      metadata: { name: "common-runtime" },
      data: { SHARED: "shared", SINGLE: "001", UNUSED: "", RETAINED: "legacy" },
    }));
    write("commons/dev/configmaps/flyway-runtime.yaml", YAML.stringify({
      apiVersion: "v1",
      kind: "ConfigMap",
      metadata: { name: "common-flyway" },
      data: { "V1__init.sql": "SELECT 1;" },
    }));
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("reports common values actions separately without changing the legacy inventory", () => {
    write(valuesFile, YAML.stringify({
      commons: { runtime: { shared: "shared", empty: "", number: 7, nested: { value: "x" }, templated: "{{.Values.local.x}}" } },
    }));
    write("microservices/api/dev/values.yaml", `configmap:
  IGNORED: "{{.Values.commons.runtime.shared}}"
deployment:
  envFromConfigmaps:
    LEGACY: "common-runtime.SHARED"
    LOCAL: "{{.Values.name}}.LOCAL"
  env:
    SHARED: " {{.Values.commons.runtime.shared}} "
    URL: "jdbc:{{ .Values.commons.runtime.shared }}:{{.Values.commons.runtime.missing}}"
    JOIN: "{{.Values.commons.runtime.shared}}:{{.Values.commons.runtime.empty}}"
    EMPTY: "{{- .Values.commons.runtime.empty -}}"
    COMPLEX: '{{ default "x" .Values.commons.runtime.shared }}'
    NUMBER: "{{.Values.commons.runtime.number}}"
    OBJECT: "{{.Values.commons.runtime.nested}}"
    TEMPLATED: "{{.Values.commons.runtime.templated}}"
  initContainers:
    - name: init
      env:
        SHARED: "{{.Values.commons.runtime.shared}}"
frontend:
  env.js:
    window.pagopa_env:
      FLAG: "{{.Values.commons.runtime.shared}}"
      fromConfigmaps:
        LOCAL: "{{.Values.name}}.FLAG"
`);
    write("jobs/worker/dev/values.yaml", `cronjob:
  env:
    SHARED: "{{.Values.commons.runtime.shared}}"
`);
    const result = run("task1-verify");
    expect(result.status, result.stderr + result.stdout).toBe(0);
    const summary = report("task-1-inventory-summary-dev.json");
    const metric = (name: string) => summary.find((row) => row.metric === name)?.value;
    expect(metric("status.OK")).toBe(1);
    expect(metric("status.TEMPLATE_REFERENCE")).toBe(2);
    expect(metric("references")).toBe(3);
    expect(metric("commonValues.status.OK")).toBe(8);
    expect(metric("commonValues.status.OK.direct")).toBe(5);
    expect(metric("commonValues.status.OK.embedded")).toBe(3);
    expect(metric("commonValues.status.MISSING")).toBe(1);
    expect(metric("commonValues.status.UNVERIFIED")).toBe(4);
    expect(read(`${reports}/task-1-inventory-summary-dev.csv`)).toContain("commonValues.status.OK.direct,5,");
    expect(read(`${reports}/task-1-inventory-summary-dev.csv`)).toContain("commonValues.status.OK.embedded,3,");
    expect(report("task-1-inventory-dev.json")).toHaveLength(3);
    succeed("task2-classify");
    expect(report("task-2-classify-common-configmaps-dev.json").find((row) => row.key === "SHARED"))
      .toMatchObject({ classification: "WORKLOAD_VALUE", distinctWorkloadCount: 1 });
  });

  it("reports unavailable common values as unverified without changing inventory success", () => {
    write("microservices/api/dev/values.yaml", `deployment:
  env:
    VALUE: "{{.Values.commons.runtime.shared}}"
`);
    for (const invalid of [undefined, "commons: [invalid"]) {
      if (invalid !== undefined) write(valuesFile, invalid);
      const result = run("task1-verify");
      expect(result.status, result.stderr + result.stdout).toBe(0);
      expect(result.stderr).toContain("Cannot read common values:");
      const summary = report("task-1-inventory-summary-dev.json");
      expect(summary.find((row) => row.metric === "commonValues.status.OK")?.value).toBe(0);
      expect(summary.find((row) => row.metric === "commonValues.status.OK.direct")?.value).toBe(0);
      expect(summary.find((row) => row.metric === "commonValues.status.OK.embedded")?.value).toBe(0);
      expect(summary.find((row) => row.metric === "commonValues.status.MISSING")?.value).toBe(0);
      expect(summary.find((row) => row.metric === "commonValues.status.UNVERIFIED")?.value).toBe(1);
    }
  });

  it("counts distinct workloads globally per key, not individual sections or grouped report rows", () => {
    write("microservices/api/dev/values.yaml", `deployment:
  envFromConfigmaps:
    SHARED: "common-runtime.SHARED"
    SINGLE: "common-runtime.SINGLE"
  initContainers:
    - name: init
      envFromConfigmaps:
        INIT_SHARED: "common-runtime.SHARED"
        INIT_SINGLE: "common-runtime.SINGLE"
`);
    write("jobs/api/dev/values.yaml", `cronjob:
  envFromConfigmaps:
    JOB_SHARED: "common-runtime.SHARED"
`);
    succeed("task1-verify");
    const result = run("task2-classify");
    expect(result.status, result.stderr + result.stdout).toBe(0);
    const classification = report("task-2-classify-common-configmaps-dev.json");
    const shared = classification.filter((row) => row.key === "SHARED");
    expect(shared).toHaveLength(3);
    for (const row of shared) {
      expect(row).toMatchObject({
        referenceCount: 2, distinctWorkloadCount: 2, keyReferenceCount: 3, classification: "COMMON_VALUE",
      });
    }
    const single = classification.filter((row) => row.key === "SINGLE");
    expect(single).toHaveLength(2);
    for (const row of single) {
      expect(row).toMatchObject({
        referenceCount: 1, distinctWorkloadCount: 1, keyReferenceCount: 2, classification: "WORKLOAD_VALUE",
      });
    }
    expect(classification.find((row) => row.key === "UNUSED")).toMatchObject({
      referenceCount: 0, distinctWorkloadCount: 0, keyReferenceCount: 0, classification: "OBSOLETE",
    });

    const summary = report("task-2-classify-summary-dev.json");
    const metric = (name: string) => summary.find((row) => row.metric === name)?.value;
    expect(metric("rows")).toBe(7);
    expect(metric("configMapKeys")).toBe(4);
    expect(metric("references")).toBe(5);
    expect(metric("classification.COMMON_VALUE")).toBe(1);
    expect(metric("classification.WORKLOAD_VALUE")).toBe(1);
    expect(metric("classification.OBSOLETE")).toBe(2);
    expect(read(`${reports}/task-2-classify-summary-dev.csv`)).toContain("classification.COMMON_VALUE,1,Distinct ConfigMap keys");
    expect(result.stdout).toContain("Classification report rows generated (grouped references): 7");
    expect(result.stdout).toContain("COMMON_VALUE keys: 1");

    const mappingResult = run("task3-build-mapping");
    expect(mappingResult.status, mappingResult.stderr + mappingResult.stdout).toBe(0);
    expect(mappingResult.stdout).toContain("Mapping rows generated (distinct ConfigMap keys): 4");
    expect(mappingResult.stdout).toContain("Common values to generate: 4");
    succeed("task5-build-common-values");
    expect(Object.keys(YAML.parse(read(valuesFile)).commons.runtime)).toHaveLength(4);

    succeed("task0-compare-environments");
    const compared = report("task-0-compare-cross-environment-classification.json");
    expect(compared.find((row) => row.key === "SHARED")).toMatchObject({
      referenceCount: 2, distinctWorkloadCount: 2, keyReferenceCount: 3,
    });
    expect(compared.find((row) => row.key === "SINGLE")).toMatchObject({
      referenceCount: 1, distinctWorkloadCount: 1, keyReferenceCount: 2,
    });
    expect(compared.find((row) => row.key === "UNUSED")).toMatchObject({
      referenceCount: 0, distinctWorkloadCount: 0, keyReferenceCount: 0,
    });
  });

  it("migrates all three classes, retaining history and only rewriting existing consumers", () => {
    map([
      ["SHARED", "COMMON_VALUE", 2],
      ["SINGLE", "WORKLOAD_VALUE", 1],
      ["UNUSED", "OBSOLETE", 0],
      ["RETAINED", "KEEP_AS_CONFIGMAP", 1],
    ]);
    const mapping = report("task-3-mapping-common-values-dev.json");
    for (const [key, classification] of [
      ["SHARED", "COMMON_VALUE"], ["SINGLE", "WORKLOAD_VALUE"], ["UNUSED", "OBSOLETE"],
    ]) {
      expect(mapping.find((row) => row.sourceKey === key)).toMatchObject({
        classification, destinationType: "COMMON_VALUE",
        targetPath: `commons.runtime.${key.toLowerCase()}`,
        targetRef: `{{.Values.commons.runtime.${key.toLowerCase()}}}`,
      });
    }

    write("microservices/api/dev/values.yaml", `deployment:
  env:
    CONNECTION: "prefix-$(SINGLE)"
  envFromConfigmaps:
    SHARED: "common-runtime.SHARED"
    SINGLE: "common-runtime.SINGLE"
    RETAINED: "common-runtime.RETAINED"
  initContainers:
    - name: init
      envFromConfigmaps:
        INIT_SINGLE: "common-runtime.SINGLE"
`);
    write("jobs/worker/dev/values.yaml", `cronjob:
  envFromConfigmaps:
    SHARED: "common-runtime.SHARED"
`);
    const unrelated = "deployment:\n  env:\n    LOCAL: \"unchanged\"\n";
    write("microservices/unrelated/dev/values.yaml", unrelated);
    succeed("task5-build-common-values");
    expect(YAML.parse(read(valuesFile))).toEqual({
      commons: { runtime: { shared: "shared", single: "001", unused: "" } },
    });
    expect(report("task-5-build-values-coverage-dev.json").map((row) => [
      row.classification, row.migrationStatus,
    ])).toEqual(expect.arrayContaining([
      ["COMMON_VALUE", "MIGRATED_TO_COMMONS"],
      ["WORKLOAD_VALUE", "MIGRATED_TO_COMMONS"],
      ["OBSOLETE", "MIGRATED_TO_COMMONS"],
      ["KEEP_AS_CONFIGMAP", "EXCLUDED_FROM_COMMONS"],
    ]));
    const sync = JSON.parse(read(`${reports}/task-5-build-values-sync-mapping-dev.json`));
    expect(sync.mappings).toHaveLength(3);
    succeed("task6-validate-common-values");

    const original = read("microservices/api/dev/values.yaml");
    succeed("task7-migrate-workloads");
    expect(read("microservices/api/dev/values.yaml")).toBe(original);
    succeed("task7-migrate-workloads", "--apply");
    const migrated = YAML.parse(read("microservices/api/dev/values.yaml"));
    expect(migrated.deployment.env).toEqual({
      CONNECTION: "prefix-{{.Values.commons.runtime.single}}",
      SHARED: "{{.Values.commons.runtime.shared}}",
      SINGLE: "{{.Values.commons.runtime.single}}",
    });
    expect(migrated.deployment.envFromConfigmaps).toEqual({ RETAINED: "common-runtime.RETAINED" });
    expect(migrated.deployment.initContainers[0].env).toEqual({ INIT_SINGLE: "{{.Values.commons.runtime.single}}" });
    expect(YAML.parse(read("jobs/worker/dev/values.yaml"))).toEqual({
      cronjob: { env: { SHARED: "{{.Values.commons.runtime.shared}}" } },
    });
    expect(read("microservices/unrelated/dev/values.yaml")).toBe(unrelated);
    expect(report("task-7-migrate-workloads-dev.json").find((row) => row.envVar === "SINGLE"))
      .toMatchObject({ classification: "WORKLOAD_VALUE", status: "MIGRATED" });

    succeed("task7-migrate-workloads", "--apply");
    succeed("task6-validate-common-values");
  });

  it("counts identical key names in different ConfigMaps separately", () => {
    write("commons/dev/configmaps/other.yaml", YAML.stringify({
      apiVersion: "v1",
      kind: "ConfigMap",
      metadata: { name: "common-other" },
      data: { SHARED: "other" },
    }));
    write("microservices/api/dev/values.yaml", `deployment:
  envFromConfigmaps:
    FIRST: "common-runtime.SHARED"
    SECOND: "common-other.SHARED"
`);
    succeed("task1-verify");
    succeed("task2-classify");
    const summary = report("task-2-classify-summary-dev.json");
    expect(summary.find((row) => row.metric === "classification.WORKLOAD_VALUE")?.value).toBe(2);
    succeed("task3-build-mapping");
    expect(report("task-3-mapping-common-values-dev.json").filter((row) => row.sourceKey === "SHARED"))
      .toHaveLength(2);
  });

  it("distinguishes retained ConfigMap entries from common values in mapping totals", () => {
    map([["SHARED", "COMMON_VALUE", 2], ["RETAINED", "KEEP_AS_CONFIGMAP", 1]]);
    const result = run("task3-build-mapping");
    expect(result.status, result.stderr + result.stdout).toBe(0);
    expect(result.stdout).toContain("Mapping rows generated (distinct ConfigMap keys): 2");
    expect(result.stdout).toContain("Common values to generate: 1");
    succeed("task5-build-common-values");
    expect(Object.keys(YAML.parse(read(valuesFile)).commons.runtime)).toHaveLength(1);
  });

  it("builds values without COMMON_VALUE rows and rejects missing or changed single/zero-consumer values", () => {
    write("commons/dev/configmaps/runtime.yaml", YAML.stringify({
      apiVersion: "v1",
      kind: "ConfigMap",
      metadata: { name: "common-runtime" },
      data: { SINGLE: "001", UNUSED: "" },
    }));
    map([["SINGLE", "WORKLOAD_VALUE", 1], ["UNUSED", "OBSOLETE", 0]]);
    succeed("task5-build-common-values");
    expect(YAML.parse(read(valuesFile))).toEqual({
      commons: { runtime: { single: "001", unused: "" } },
    });
    succeed("task6-validate-common-values");
    write(valuesFile, YAML.stringify({ commons: { runtime: { single: "changed" } } }));
    const result = run("task6-validate-common-values");
    expect(result.status).toBe(1);
    const validation = report("task-6-validate-common-values-dev.json");
    expect(validation.find((row) => row.sourceKey === "SINGLE")).toMatchObject({ status: "VALUE_MISMATCH" });
    expect(validation.find((row) => row.sourceKey === "UNUSED")).toMatchObject({ status: "MISSING" });
  });

  it("uses collision-safe commons references for the newly migrated classes", () => {
    map([["A_B", "WORKLOAD_VALUE", 1], ["A-B", "OBSOLETE", 0]]);
    const mapping = report("task-3-mapping-common-values-dev.json");
    expect(new Set(mapping.map((row) => row.targetPath)).size).toBe(2);
    for (const row of mapping) {
      expect(row.targetRef).toBe(`{{.Values.${row.targetPath}}}`);
    }
  });

  it("rejects old workload-only mappings and Flyway sources instead of silently excluding them", () => {
    map([["SINGLE", "WORKLOAD_VALUE", 1]]);
    const mapping = report("task-3-mapping-common-values-dev.json");
    mapping[0].destinationType = "WORKLOAD_VALUE";
    mapping[0].targetPath = "workload.runtime.single";
    write(mappingFile, JSON.stringify(mapping));
    expect(run("task5-build-common-values").stderr).toContain("regenerate the mapping with task 3");
    expect(fs.existsSync(path.join(root, valuesFile))).toBe(false);

    mapping[0].destinationType = "COMMON_VALUE";
    mapping[0].targetPath = "commons.runtime.single";
    mapping[0].sourceConfigMap = "common-flyway";
    mapping[0].sourceKey = "V1__init.sql";
    write(mappingFile, JSON.stringify(mapping));
    expect(run("task5-build-common-values").stderr).toContain("Migration ConfigMap cannot be materialized");
    expect(fs.existsSync(path.join(root, valuesFile))).toBe(false);
  });
});
