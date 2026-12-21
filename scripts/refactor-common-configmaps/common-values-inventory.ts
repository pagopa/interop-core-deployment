import * as path from "path";
import { isMap, isScalar, isSeq } from "yaml";
import type { SummaryMetric } from "./csv.js";
import { scalarText, yamlDocument } from "./yaml-source.js";

type CommonValuesStatus = "OK" | "MISSING" | "UNVERIFIED";

const COMMON_VALUES_MARKER = /\.Values\.commons(?=[.\s|),\]}]|$)/;
const DIRECT_COMMON_VALUES_ACTION = /^\{\{-?\s*\.Values\.commons((?:\.[A-Za-z0-9_]+)+)\s*-?\}\}$/;

export function collectCommonValuesActions(node: unknown, currentPath: string, actions: string[]): void {
  if (isSeq(node)) {
    node.items.forEach((item, index) => collectCommonValuesActions(item, `${currentPath}[${index}]`, actions));
    return;
  }
  if (!isMap(node)) {
    return;
  }

  const isFrontendEnv = currentPath === "frontend.env.js.window.pagopa_env";
  for (const item of node.items) {
    const key = String(isScalar(item.key) ? item.key.value : item.key);
    const nextPath = currentPath ? `${currentPath}.${key}` : key;
    const isWorkloadEnv = key === "env" && /^(deployment|cronjob)(?:[.[]|$)/.test(currentPath);
    const values = isWorkloadEnv && isMap(item.value)
      ? item.value.items.map((variable) => variable.value)
      : isFrontendEnv ? [item.value] : undefined;
    if (!values) {
      collectCommonValuesActions(item.value, nextPath, actions);
      continue;
    }
    for (const value of values) {
      for (const match of (scalarText(value) ?? "").matchAll(/\{\{[\s\S]*?(?:\}\}|$)/g)) {
        if (COMMON_VALUES_MARKER.test(match[0])) {
          actions.push(match[0]);
        }
      }
    }
  }
}

export function commonValuesMetrics(root: string, env: string, actions: string[]): SummaryMetric[] {
  const counts: Record<CommonValuesStatus, number> = { OK: 0, MISSING: 0, UNVERIFIED: 0 };
  let contents: unknown;
  let available = false;
  if (actions.length > 0) {
    try {
      contents = yamlDocument(path.join(root, "commons", env, "values-commons.yaml")).contents;
      available = true;
    } catch (error) {
      console.warn(`Cannot read common values: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  for (const action of actions) {
    const match = DIRECT_COMMON_VALUES_ACTION.exec(action);
    if (!available || !match) {
      counts.UNVERIFIED += 1;
      continue;
    }
    let node: unknown = contents;
    for (const part of ["commons", ...match[1].slice(1).split(".")]) {
      node = isMap(node) ? node.get(part, true) : undefined;
      if (node === undefined) {
        break;
      }
    }
    if (node === undefined) {
      counts.MISSING += 1;
    } else {
      const value = scalarText(node);
      counts[value === undefined || value.includes("{{") || value.includes("}}") ? "UNVERIFIED" : "OK"] += 1;
    }
  }
  return [
    { metric: "commonValues.status.OK", value: counts.OK, description: "Direct common values template actions resolved to literal strings; not a Helm render or equivalence check" },
    { metric: "commonValues.status.MISSING", value: counts.MISSING, description: "Direct common values template actions whose paths are absent from values-commons.yaml" },
    { metric: "commonValues.status.UNVERIFIED", value: counts.UNVERIFIED, description: "Common values template actions that could not be statically resolved" },
  ];
}
