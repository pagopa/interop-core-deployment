export function migratesToCommons(classification: string): boolean {
  switch (classification) {
    case "COMMON_VALUE":
    case "WORKLOAD_VALUE":
    case "OBSOLETE":
      return true;
    case "KEEP_AS_CONFIGMAP":
      return false;
    default:
      throw new Error(`Unsupported classification '${classification}'; regenerate classification and mapping.`);
  }
}
