import { copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, openSync, writeSync, closeSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { fail, field, files, keys, mapping, migrationDomainForSourceConfigMap, parseOptions, paths, readSourceConfigMap, scalarText, sourceConfigMapFiles, yamlDocument } from './common.js';
import { extractReportDir, writePhaseReport, type ReportRow, type StatusDefinition } from './phase-report.js';

const usage = `Generate Flyway migration values from Kubernetes ConfigMaps.

Usage: npm run generate -- --root <project_root> --environment <environment> [--prune] [--report-dir <dir>]
Options: -r, --root   Absolute project root
         -e, --environment   Environment under commons/
         -p, --prune  Remove unmatched YAML files in migrations/
         --report-dir <dir>  Write generate-<env>.{json,csv} reports into <dir>, plus
                             generate-sync-mapping-<env>.json when the generation succeeds
         -h, --help   Show this help
Requires: Node.js >=22.2.0; npm ci in scripts/migrations/flyway.
`;

function rawData(source: string, domain: string): string {
  const lines = source.split('\n');
  if (source.endsWith('\n')) lines.pop();
  
  const dataIndex = lines.findIndex(line => line.startsWith('data:'));
  if (dataIndex < 0) fail('top-level data: key not found.');

  const content: string[] = [];
  for (const line of lines.slice(dataIndex + 1)) {
    if (line && !/^\s/.test(line)) break;
    content.push(line ? `  ${line}` : '');
  }
  
  return `migrations:\n  ${domain}:\n${content.map(line => `${line}\n`).join('')}`;
}

const DEFINITIONS: Record<string, StatusDefinition> = {
  CREATED: { severity: 'ok', description: 'Migration values file did not exist and has been created from the ConfigMap.' },
  UPDATED: { severity: 'ok', description: 'Migration values file existed with different content and has been overwritten from the ConfigMap.' },
  UNCHANGED: { severity: 'ok', description: 'Migration values file already matched the ConfigMap; rewritten with identical content.' },
  NOT_WRITTEN: { severity: 'warning', description: 'Source is valid but nothing was written because other sources failed validation (all-or-nothing).' },
  INVALID_SOURCE: { severity: 'critical', description: 'Source ConfigMap is invalid or its decoded data cannot be preserved by generation; no file was written.' },
  DUPLICATE_CONFIGMAP: { severity: 'critical', description: 'Another source file declares the same metadata.name; no file was written.' },
  DUPLICATE_MIGRATION_DOMAIN: { severity: 'critical', description: 'Another source ConfigMap maps to the same migration domain; no file was written.' },
  NO_SOURCE: { severity: 'critical', description: 'No Flyway source ConfigMap was found in commons/<env>/configmaps.' },
  SOURCE_DIR_MISSING: { severity: 'warning', description: 'commons/<env> or commons/<env>/configmaps does not exist or is empty; nothing to generate.' },
  REMOVED: { severity: 'info', description: 'Migration values file without a matching ConfigMap has been removed (--prune).' },
  UNMATCHED_TARGET: { severity: 'warning', description: 'Migration values file without a matching ConfigMap; kept because --prune was not set.' },
};
const COLUMNS = ['configMap', 'keys', 'sourceFile', 'targetFile'];

/**
 * One entry of the sync mapping read by core-deployment-sync: it links a migration domain of an environment
 * that has been refactored to the legacy Flyway ConfigMap it was generated from, so that the versioned
 * migrations of the domain can be aligned on an environment that still uses the legacy ConfigMap.
 * Paths are relative to the repository root.
 */
export interface SyncMapping {
  legacy: { file: string; configMap: string };
  refactor: { file: string; domain: string };
  /** SQL keys of the domain at generation time: legacy data keys and migrations.<domain> keys are identical. */
  versionedMigrations: string[];
}

export function syncMappingFile(reportDir: string, environment: string): string {
  return join(reportDir, `generate-sync-mapping-${environment}.json`);
}

export async function main(): Promise<void> {
  const { reportDir, args } = extractReportDir(process.argv.slice(2));
  const options = parseOptions(args, true);
  if (options.help) {
    process.stdout.write(usage);
    return;
  }
  const rows: ReportRow[] = [];
  const report = () => writePhaseReport(reportDir, `generate-${options.environment}`, {
    phase: 'generate', environment: options.environment, root: options.root, definitions: DEFINITIONS, columns: COLUMNS, rows,
    parameters: { prune: options.prune },
  });
  const label = (file: string) => relative(options.root, file);
  const directories = paths(options);
  for (const directory of [directories.commons, directories.configmaps]) {
    if (!existsSync(directory) || !statSync(directory).isDirectory()) {
      console.error(`WARN - Directory not found: ${directory}`);
      rows.push({ status: 'SOURCE_DIR_MISSING', detail: `Directory not found: ${label(directory)}` });
      report();
      return;
    }
  }
  if (files(directories.configmaps, /./).length === 0) {
    console.error(`WARN - ConfigMap directory is empty: ${directories.configmaps}`);
    rows.push({ status: 'SOURCE_DIR_MISSING', detail: `ConfigMap directory is empty: ${label(directories.configmaps)}` });
    report();
    return;
  }

  const temporary = mkdtempSync(join(tmpdir(), 'flyway-migrations-'));
  let stagedMapping: string | undefined;
  try {
    const sourceFiles = sourceConfigMapFiles(directories.configmaps);
    const valid: ReportRow[] = [];
    const syncMappings: SyncMapping[] = [];
    const seenNames = new Map<string, string>();
    const seenDomains = new Map<string, string>();
    for (const sourceFile of sourceFiles) {
      let name = '';
      try {
        const source = readSourceConfigMap(sourceFile);
        name = source.name;
        const previousName = seenNames.get(name);
        if (previousName) {
          rows.push({ status: 'DUPLICATE_CONFIGMAP', configMap: name, sourceFile: label(sourceFile), detail: `Duplicate metadata.name '${name}' found in '${label(previousName)}' and '${label(sourceFile)}'.` });
          continue;
        }
        seenNames.set(name, sourceFile);
        const domain = migrationDomainForSourceConfigMap(name);
        const previousDomain = seenDomains.get(domain);
        if (previousDomain) {
          rows.push({ status: 'DUPLICATE_MIGRATION_DOMAIN', configMap: name, sourceFile: label(sourceFile), detail: `Migration domain '${domain}' is already generated from '${label(previousDomain)}'.` });
          continue;
        }
        seenDomains.set(domain, sourceFile);
        const keyCount = Object.keys(source.data).length;

        const outputFile = join(temporary, `${domain}.yaml`);
        let fd: number;
        try {
          fd = openSync(outputFile, 'wx');
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code === 'EEXIST') {
            rows.push({ status: 'DUPLICATE_CONFIGMAP', configMap: name, sourceFile: label(sourceFile), detail: `Duplicate metadata.name '${name}' found while processing '${label(sourceFile)}'.` });
            continue;
          }
          throw err;
        }
        try {
          writeSync(fd, rawData(readFileSync(sourceFile, 'utf8'), domain));
        } finally {
          closeSync(fd);
        }
        const generatedData = yamlDocument(outputFile).getIn(['migrations', domain], true);
        if (!mapping(generatedData) || keys(generatedData).length !== keyCount ||
            Object.entries(source.data).some(([key, value]) => scalarText(field(generatedData, key)) !== value)) {
          fail(`${sourceFile}: generated migration values do not preserve source data; unsupported YAML layout.`);
        }
        const targetFile = label(join(directories.migrations, `${domain}.yaml`));
        valid.push({ status: 'NOT_WRITTEN', configMap: name, keys: keyCount, sourceFile: label(sourceFile), targetFile, detail: '' });
        syncMappings.push({
          legacy: { file: label(sourceFile), configMap: name },
          refactor: { file: targetFile, domain },
          versionedMigrations: Object.keys(source.data),
        });
      } catch (err) {
        rows.push({ status: 'INVALID_SOURCE', configMap: name, sourceFile: label(sourceFile), detail: err instanceof Error ? err.message : String(err) });
      }
    }
    if (sourceFiles.length === 0) rows.push({ status: 'NO_SOURCE', detail: `No Flyway source ConfigMaps found in ${label(directories.configmaps)}.` });

    if (rows.length > 0) {
      const invalid = rows.length;
      rows.push(...valid.map(row => ({ ...row, detail: `${row.keys} migration key(s) valid but not written: ${invalid} other source problem(s).` })));
      console.error(`FAILED - ${rows.length - valid.length} invalid source(s); no file was written:\n${rows.filter(row => row.detail).map(row => `- ${row.detail}`).join('\n')}`);
      report();
      process.exitCode = 1;
      return;
    }

    // The sync mapping is staged next to its destination before any target is written, and published only
    // after every target has been written: a failed run never replaces the mapping of a previous run.
    const mappingFile = reportDir ? syncMappingFile(reportDir, options.environment) : undefined;
    if (mappingFile) {
      mkdirSync(dirname(mappingFile), { recursive: true });
      stagedMapping = join(dirname(mappingFile), `.${basename(mappingFile)}.${process.pid}.tmp`);
      writeFileSync(stagedMapping, `${JSON.stringify({ schemaVersion: 1, mappings: syncMappings }, null, 2)}\n`, 'utf8');
    }

    mkdirSync(directories.migrations, { recursive: true });
    for (const row of valid) {
      if (typeof row.configMap !== 'string') fail('Generated row is missing its source ConfigMap name.');
      const generatedFile = join(temporary, `${migrationDomainForSourceConfigMap(row.configMap)}.yaml`);
      const destination = join(directories.migrations, basename(generatedFile));
      const content = readFileSync(generatedFile, 'utf8');
      const previous = existsSync(destination) ? readFileSync(destination, 'utf8') : undefined;
      copyFileSync(generatedFile, destination);
      const status = previous === undefined ? 'CREATED' : previous === content ? 'UNCHANGED' : 'UPDATED';
      const action = { CREATED: 'created', UNCHANGED: 'already up to date', UPDATED: 'content changed and overwritten' }[status];
      rows.push({ ...row, status, detail: `${row.keys} migration key(s) from ${row.sourceFile}; ${row.targetFile} ${action}.` });
      console.log(`GENERATED - ${label(destination)}`);
    }
    for (const existingFile of files(directories.migrations, /\.ya?ml$/)) {
      if (existsSync(join(temporary, basename(existingFile)))) continue;
      if (options.prune) {
        rmSync(existingFile);
        console.log(`REMOVED UNMATCHED FILE - ${label(existingFile)}`);
      }
      rows.push({
        status: options.prune ? 'REMOVED' : 'UNMATCHED_TARGET',
        targetFile: label(existingFile),
        detail: `No Flyway ConfigMap in ${label(directories.configmaps)} generates ${basename(existingFile)}; ${options.prune ? 'removed' : 'kept (use --prune to remove)'}.`,
      });
    }
    if (mappingFile && stagedMapping) {
      renameSync(stagedMapping, mappingFile);
      stagedMapping = undefined;
      console.log(`SYNC MAPPING - ${mappingFile} (${syncMappings.length} domain(s))`);
    }
    console.log(`DONE - Generated ${valid.length} Flyway migration file(s) for environment '${options.environment}'.`);
    console.log(`ConfigMap source directory contains ${sourceFiles.length} Flyway source file(s).`);
    console.log(`Migrations dir contains # of files: ${files(directories.migrations, /./).length}`);
    report();
  } finally {
    rmSync(temporary, { recursive: true, force: true });
    if (stagedMapping) rmSync(stagedMapping, { force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err: unknown) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}
