# interop-core-deployment

## Common ConfigMaps refactor: developer guide


## Flyway migrations refactor: developer guide
Use this guide to manage Flyway migrations after the target environment has been refactored from **shared Flyway ConfigMaps** to **Helm values**.<br>
It does not describe how to refactor an environment.<br>
The refactoring procedure and the timing of legacy ConfigMap cleanup are owned by the infrastructure team.

---
### Files structure
Refactoring Flyway migrations from shared ConfigMaps to Helm values changes the structure and contents of the files.<br>
Once the refactor is complete for a given environment, the `commons/<env>/migrations/` directory will contain domain files named `flyway-<domain>.yaml`.<br>
Moreover, the `flywayInitContainer.migrationsConfigmap` key is the workload's values.yaml files will be replaced by the `flywayInitContainer.migrationDomain` key.<br>

Each domain file is a **Helm values file**, not a Kubernetes manifest as in the legacy model.<br>
It is recommended to have **exactly one file per domain**, with a `flyway` prefix in the name.<br>

Example of domain file in the `commons/<env>/migrations/` directory:
```yaml
migrations:
  flyway-<domain>:
    V1__Init.sql: |-
      ...
    V2__Add_column.sql: |-
      ...
```

The domain file contains a top-level `migrations` key and a nested key representing the **domain name** (e.g. `flyway-digest-tracking`).<br>
The **domain name** is independent from the filename or the name of the generated ConfigMap.<br>
The key representing the **domain name** contains multiple **SQL keys** (e.g. `V1__Init.sql` and `V2__Add_status.sql`).<br>
Each SQL key contains the SQL of a **versioned migration**.<br>
In other words, the contents of the **domain name** key correspond to the contents of the `data` key in the legacy ConfigMaps.<br>

⚠️ Note:<br>
Do not include the key `apiVersion`, `kind`, `metadata` or `data` in the domain file because it is not a Kubernetes manifest.<br>
The value of `flywayInitContainer.migrationDomain` in the workload's `values.yaml` **must match** the **domain name**, not the name of the domain file.<br>
The `commons/<env>/configmaps/` directory continues to contain the other legacy ConfigMaps.<br>
This refactor affects only ConfigMaps containing Flyway migrations, not the application ConfigMaps that remain unaffected.

---
### How the operations change
| Operation | Before porting | After porting |
| --- | --- | --- |
| Add a versioned migration to an existing ConfigMap | Edit the `data` key in the ConfigMap manifest in `commons/<env>/configmaps/`. | Edit `migrations.<domain>` in the domain file in `commons/<env>/migrations/`. |
| Add a new domain | Create a Kubernetes manifest for a new ConfigMap in `commons/<env>/configmaps/`. | Create a `.yaml` or `.yml` file with a top-level `migrations` key and a nested key for the domain name. |
| Have a workload to apply a migration | Reference the ConfigMap name in `flywayInitContainer.migrationsConfigmap` in the workload's values.yaml file. | Reference the domain name in `flywayInitContainer.migrationDomain` in the workload's values.yaml file |
| Create the ConfigMap in the cluster | The shared ConfigMap manifest is applied during the deployment process | The Helm chart renders the workload and generates a dedicated ConfigMap which is applied during the deployment process |

---
### Prerequisites
Before performing operations on Flyway migrations for a target environment:
1. confirm that the Flyway refactor is complete for that environment, keeping in mind that the presence of `commons/<env>/migrations/` alone is not enough;
2. check that the environment uses compatible Helm charts (in `commons/<env>/Chart.yaml`) and deployment scripts versions, and that the consumer workload selects the domain with `flywayInitContainer.migrationDomain`, rather than `flywayInitContainer.migrationsConfigmap`;
4. If the environment still uses legacy ConfigMaps or its status is unclear, do not switch the workload nor edit legacy ConfigMaps and values.

---
### Add a versioned migration to an existing domain
To add a versioned migration to an existing domain:
1. find the domain file in `commons/<env>/migrations/`;
2. check the migrations already defined in the domain file while considering migrations in concurrent PRs as well; 
3. choose an unused SQL key that follows the convention, such as `V2__Add_status.sql`;
3. add the new SQL key and its SQL body, while keeping existing entries untouched;
4. open the PR.

Example of adding a versioned migration to a domain file:
```yaml
migrations:
  flyway-digest-tracking:
    V1__Init.sql: |-
      -- already existing versioned migration
    V2__Add_status.sql: |-
      -- new versioned migration added
```

⚠️ **Preserve migration history**<br>
Never edit, rename, renumber, or remove an already-applied versioned migration.<br>
Add a corrective migration instead.<br>
Avoid bulk reformatting: YAML block markers (`|` and `|-`), whitespace, and line endings can change the mounted content.<br>
Keep existing placeholders such as `${NAMESPACE}` intact.

---
### Create a domain
To create a new domain and to make it referenced by a workload:
1. Create a `commons/<env>/migrations/flyway-<domain>.yaml` file with a `migrations.flyway-<domain>` mapping and the first versioned migration, as follows:
   ```yaml
   migrations:
     flyway-<domain>:
       V1__Init.sql: |-
         ...
   ```
2. Configure the workloads that must apply the migration as follows:

   for a Deployment (`microservices/<workload>/<env>/values.yaml`):
   ```yaml
   deployment:
     flywayInitContainer:
       create: true
       migrationDomain: flyway-<domain>
   ```

   for a CronJob (`jobs/<workload>/<env>/values.yaml`):
   ```yaml
   cronjob:
     flywayInitContainer:
       create: true
       migrationDomain: flyway-<domain>
   ```

3. Check the rest of the `flywayInitContainer` configuration: Flyway image, database connection, credentials, schema, and placeholders.<br>
   The`migrationDomain` key only selects the SQL.<br>
⚠️ Do not define both `migrationsConfigmap` and `migrationDomain` keys: they are **mutually exclusive**.

4. Open the PR containing the domain file and the workloads references.

---
### Shared domains
Several workloads can reference the same domain.<br> 
The domain file is authored once, however the Helm chart renders a dedicated ConfigMap for each workload referencing it.<br> 
Do not manually create a dedicated ConfigMap for a consumer workload: it is Helm chart's responsibility and it's done automatically.<br>
A change to a shared domain affects all the consumer workloads, so it is recommended to track them down before and after the deployment.<br> 

To find all the workloads that reference a specific domain in a target environment:
   ```bash
   git grep -n -F 'flyway-<domain>' -- 'microservices/*/dev/values.yaml' 'jobs/*/dev/values.yaml'
   ```

---
### After the deployment
The Helm chart only **renders** the manifests of the dedicated ConfigMaps.<br> 
Each dedicated ConfigMap is mounted as a volume under `/flyway/sql` in the `migrate-db` init container of the Pods.<br>
When Flyway runs, it applies the versioned migrations.<br> 

⚠️ Do not run `kubectl apply` on a domain file or edit a generated ConfigMap in the cluster.