# interop-core-deployment

## 1. Common ConfigMaps refactor: developer guide
Use this guide to manage **common ConfigMaps** after the target environment has been refactored.<br>
The refactoring process includes porting both shared **applications** and **Flyway migrations** ConfigMaps to **Helm values**.<br>
The guide does not describe how to refactor an environment.<br>
The refactoring process and the timing of legacy ConfigMap cleanup are owned by the infrastructure team.

---
### 1.1. Applications ConfigMaps refactor
The following section describes how to manage shared applications ConfigMaps after the target environment has been refactored from **shared ConfigMaps** to **Helm values**.<br>


#### 1.1.1. **Files structure**
Refactoring shared applications ConfigMaps to Helm values changes the structure and contents of the files.<br>
Once the refactor is complete for a given environment, a new `values-commons.yaml` file will be present in the `commons/<env>/` directory.<br>
Moreover, the references to **values in shared applications ConfigMaps** that were defined as keys under `envFromConfigmaps` in the workload's values.yaml files will be replaced by keys under `env` and the values will reference Helm values in the new `values-commons.yaml` file.<br>
⚠️ The `envFromConfigmaps` key may **still be present** in the workload's values.yaml file as they continue to reference values in **dedicated** ConfigMaps, **not in shared ones**.

The `values-commons.yaml` file is a **Helm values file**.<br>
There will be **only one** file for each environment.<br>
It contains a top-level `commons` key and second-level keys.<br>
Each second-level key is referred to as a **shared value domain** and represents in **camel case** the name of the **shared applications ConfigMap** to which it has been removed the `common-` prefix (e.g. from `common-kafka` to `kafka`).<br>
Each second-level key contains multiple third-level keys that represent in **camel case** the keys under the `data` key in the legacy shared application ConfigMap manifest.<br>

Example of `values-commons.yaml` file:
```yaml
commons:
  kafka:
    kafkaBrokers: "broker-1:9098,broker-2:9098"
```

Example of the legacy `common-kafka` ConfigMap manifest:
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: common-kafka
  namespace: <env>
data:
  KAFKA_BROKERS: "broker-1:9098,broker-2:9098"
```


Before the refactor, referencing a value in shared applications ConfigMaps worked as follows.<br>
Example of referencing the `KAFKA_BROKERS` value defined in the shared applications ConfigMap named `common-kafka` as environment variable in a workload's values.yaml file:
```yaml
deployment:
  envFromConfigmaps:
    KAFKA_BROKERS: "common-kafka.KAFKA_BROKERS"
```

After the refactor, you must reference a Helm value in the `values-commons.yaml` file as follows.<br>
Example of referencing the `kafkaBrokers` Helm value defined in the `values-commons.yaml` file as environment variable in the workload's values.yaml file:
```yaml
deployment:
  env:
    KAFKA_BROKERS: "{{.Values.commons.kafka.kafkaBrokers}}"
```

⚠️ For the **frontend** workload, the shared values references is slightly different.<br>
Example of referencing a feature flag value defined in the `values-commons.yaml` file as environment variable in the frontend's values.yaml file:
```yaml
frontend:
  env.js:
    window.pagopa_env:
      FEATURE_FLAG_ADMIN_CLIENT: "{{.Values.commons.featureFlags.featureFlagAdminClient}}"
```

#### 1.1.2. **How the operations change**
| Operation | Before the refactor | After the refactor |
| --- | --- | --- |
| Edit a shared value | Edit the value under the `data` key in the shared applications ConfigMap manifest in `commons/<env>/configmaps/`. | Edit the value in the `commons/<env>/values-commons.yaml` file. |
| Add a shared value | Add a key-value pair under `data` in the ConfigMap manifest in `commons/<env>/configmaps/`. | Add a key-value pair under `commons.<domain>` in the `commons/<env>/values-commons.yaml` file. |
| Add a new shared values domain | Create a Kubernetes manifest for a new applications ConfigMap in `commons/<env>/configmaps/`. | Add a second-level key under `commons` in the `commons/<env>/values-commons.yaml` |  
| Referencing a shared value | Reference to `<configmap_name>.<key>` under the `deployment.envFromConfigmaps` or `cronjob.envFromConfigmaps` key in the workload's values.yaml. | Reference to `{{.Values.commons.<domain>.<key>}}` under the `deployment.env` or `cronjob.env` key in the workload's values.yaml. |
| Referencing a shared value in `flywayInitContainer` | Reference to `<configmap_name>.<key>` under `deployment.flywayInitContainer.envFromConfigmaps` or `cronjob.flywayInitContainer.envFromConfigmaps` key in the workload's values.yaml. | Reference to `{{.Values.commons.<domain>.<key>}}` under the `deployment.flywayInitContainer.env` or `cronjob.flywayInitContainer.env` key in the workload's values.yaml. |
| Referencing a shared value in frontend | Reference to `<configmap_name>.<key>` under `frontend.env.js.window.pagopa_env.fromConfigmaps` in the frontend's values.yaml. | Reference to `{{.Values.commons.<domain>.<key>}}` under `frontend.env.js.window.pagopa_env` in the frontend's values.yaml. |


#### 1.1.3. **Prerequisites**
Before performing operations on shared applications ConfigMaps for a target environment:
1. confirm that the shared applications ConfigMaps refactor is complete for that environment, keeping in mind that the presence of `commons/<env>/values-commons.yaml` alone is not enough;
2. check that the environment uses compatible Helm charts (in `commons/<env>/Chart.yaml`) and deployment scripts versions;
3. check that the workloads reference the shared values with `env.<key>: {{.Values.commons.<domain>.<key>}}` rather than `envFromConfigmaps.<key>: "<confgmap_name>.<key>"`;
4. If the environment still uses legacy applications ConfigMaps or its status is unclear, do not switch the workload nor edit legacy ConfigMaps and values.


#### 1.1.4. **Edit a shared value**
To edit a shared value:
1. check the consumer workloads that reference the shared value: the edit will affect all of them; 
2. edit the third-level value in the `commons/<env>/values-commons.yaml` file;
3. open the PR.


#### 1.1.5. **Add a shared value**
To add a shared value:
1. think in which already existing **shared values domain** to add the new value (e.g. `kafka`);
1. edit the `commons/<env>/values-commons.yaml` file by adding a third-level key-value pair under the second-level key representing the shared values domain (e.g. `commons.kafka`);
4. open the PR.

Example of adding a shared value to an existing `kafka` shared values domain:
```yaml
commons:
  kafka:
    kafkaBrokers: "broker-1:9098,broker-2:9098"  # already existing key-value pair
    kafkaExampleTopic: "example.events"          # new key-value pair
```

⚠️ Note:<br>
Use YAML strings for shared values, including port numbers, numbers and booleans.<br>
Using double quotes makes explicit the text type.<br>
Make sure to define **unique** third-level key **per shared value domain** in each environment.


#### 1.1.6. **Add a shared value in a new domain**
To add a shared value in a new domain:
1. think to a new domain name that must be **unique** among the second-level keys in the `commons/<env>/values-commons.yaml` file;
2. edit the `commons/<env>/values-commons.yaml` file by adding a second-level key representing the new domain that must be in **camel case** (e.g. `commons.timestreamDb`);
3. add a third-level key-value pair under the new domain;
4. open the PR.

Example of adding a value in a new shared values domain:
```yaml
commons:
  kafka:                                         # already existing shared values domain
    kafkaBrokers: "broker-1:9098,broker-2:9098"
  timestreamDb:                                  # new shared values domain
    port: "8086"                                 # new key-value pair
```


#### 1.1.7. **Referencing a shared value**
To reference a shared value in a workload's values.yaml file:
1. add a key under the `deployment.env` or `cronjob.env` key that will represent an environment variable; 
2. set its value to `{{.Values.commons.<domain>.<key>}}` making sure to reference a shared values domain and key that exist in the `commons/<env>/values-commons.yaml` file;
3. open the PR.


#### 1.1.8. **Referencing a shared value in `flywayInitContainer`**
To reference a shared value under the `deployment.flywayInitContainer` or `cronjob.flywayInitContainer` key in a workload's values.yaml file:
1. add a key under `<workload_type>.flywayInitContainer.env` that will represent an environment variable; 
2. set its value to `{{.Values.commons.<domain>.<key>}}` making sure to reference a shared values domain and key that exist in the `commons/<env>/values-commons.yaml` file;
3. open the PR.

Example of referencing a shared value in the `flywayInitContainer` block:
```yaml
deployment:
  flywayInitContainer:
    env:
      POSTGRES_HOST: "{{.Values.commons.eventStore.eventstoreDbHost}}"
```

⚠️ Make sure to **replace** the `$(POSTGRES_HOST)`, `$(POSTGRES_DB)` and `$(POSTGRES_PORT)` tokens used in other environment variables value under `<workload_type>.flywayInitContainer.env` (e.g. in `FLYWAY_URL`) with their relative Helm values:
```yaml
deployment:
  flywayInitContainer:
    env:
      POSTGRES_HOST: "{{.Values.commons.eventStore.eventstoreDbHost}}"
      POSTGRES_DB: "{{.Values.commons.eventStore.eventstoreDbName}}"
      POSTGRES_PORT: "{{.Values.commons.eventStore.eventstoreDbPort}}"
      FLYWAY_URL: jdbc:postgresql://{{.Values.commons.eventStore.eventstoreDbHost}}:{{.Values.commons.eventStore.eventstoreDbPort}}/{{.Values.commons.eventStore.eventstoreDbName}}
```

⚠️ In some workload's values.yaml files (e.g. in `authorization-management`), references to `POSTGRES_DB` are kept under `<workload_type>.flywayInitContainer.envFromConfigmaps` as they reference a value in the workload's **dedicated ConfigMap**, not in the shared one.<br>
   In such cases, make sure to **keep** the `$(POSTGRES_DB)` token in the `FLYWAY_URL` value:
```yaml
deployment:
  flywayInitContainer:
    env:
      POSTGRES_HOST: "{{.Values.commons.eventStore.eventstoreDbHost}}"
      POSTGRES_PORT: "{{.Values.commons.eventStore.eventstoreDbPort}}"
      FLYWAY_URL: jdbc:postgresql://{{.Values.commons.eventStore.eventstoreDbHost}}:$(POSTGRES_PORT)/{{.Values.commons.eventStore.eventstoreDbName}}
    envFromConfigmaps:
      POSTGRES_DB: "{{.Values.name}}.POSTGRES_DB"
```


#### 1.1.9. **Referencing a shared value in the frontend**
To reference a shared value in a workload's values.yaml file:
1. add a key under `frontend.env.js.window.pagopa_env` that will represent an environment variable; 
2. set its value to `{{.Values.commons.<domain>.<key>}}` making sure to reference a shared values domain and key that exist in the `commons/<env>/values-commons.yaml` file;
3. open the PR.


---
### 1.2. Flyway migrations ConfigMaps refactor
The following section describes how to manage Flyway migrations after the target environment has been refactored from **shared Flyway ConfigMaps** to **Helm values**.<br>


#### 1.2.1. **Files structure**
Refactoring Flyway migrations from shared ConfigMaps to Helm values changes the structure and contents of the files.<br>
Once the refactor is complete for a given environment, the `commons/<env>/migrations/` directory will contain domain files named `flyway-<domain>.yaml`.<br>
Moreover, the `flywayInitContainer.migrationsConfigmap` key in the workload's values.yaml files will be replaced by the `flywayInitContainer.migrationDomain` key.<br>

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
The `commons/<env>/configmaps/` directory continues to contain the other legacy common ConfigMaps.<br>


#### 1.2.2. **How the operations change**
| Operation | Before the refactor | After the refactor |
| --- | --- | --- |
| Add a versioned migration to an existing ConfigMap | Edit the `data` key in the ConfigMap manifest in `commons/<env>/configmaps/`. | Edit `migrations.<domain>` in the domain file in `commons/<env>/migrations/`. |
| Add a new domain | Create a Kubernetes manifest for a new ConfigMap in `commons/<env>/configmaps/`. | Create a `.yaml` or `.yml` file with a top-level `migrations` key and a nested key for the domain name. |
| Have a workload to apply a migration | Reference the ConfigMap name in `flywayInitContainer.migrationsConfigmap` in the workload's values.yaml file. | Reference the domain name in `flywayInitContainer.migrationDomain` in the workload's values.yaml file |
| Create the ConfigMap in the cluster | The shared ConfigMap manifest is applied during the deployment process | The Helm chart renders the workload and generates a dedicated ConfigMap which is applied during the deployment process |


#### 1.2.3. **Prerequisites**
Before performing operations on Flyway migrations for a target environment:
1. confirm that the Flyway migrations ConfigMaps refactor is complete for that environment, keeping in mind that the presence of `commons/<env>/migrations/` alone is not enough;
2. check that the environment uses compatible Helm charts (in `commons/<env>/Chart.yaml`) and deployment scripts versions;
3. check that the consumer workloads select the domain with `flywayInitContainer.migrationDomain` rather than `flywayInitContainer.migrationsConfigmap`;
4. If the environment still uses legacy Flyway migrations ConfigMaps or its status is unclear, do not switch the workload nor edit legacy ConfigMaps and values.


#### 1.2.4. **Add a versioned migration to an existing domain**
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


#### 1.2.5. **Add a new domain**
To add a new domain and to make it referenced by a workload:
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


#### 1.2.6. **Shared domains**
Several workloads can reference the same domain.<br> 
The domain file is authored once, however the Helm chart renders a dedicated ConfigMap for each workload referencing it.<br> 
Do not manually create a dedicated ConfigMap for a consumer workload: it is Helm chart's responsibility and it's done automatically.<br>
A change to a shared domain affects all the consumer workloads, so it is recommended to track them down before and after the deployment.<br> 

To find all the workloads that reference a specific domain in a target environment:
   ```bash
   git grep -n -F 'flyway-<domain>' -- 'microservices/*/dev/values.yaml' 'jobs/*/dev/values.yaml'
   ```


#### 1.2.7. **After the deployment**
The Helm chart only **renders** the manifests of the dedicated ConfigMaps.<br> 
Each dedicated ConfigMap is mounted as a volume under `/flyway/sql` in the `migrate-db` init container of the Pods.<br>
When Flyway runs, it applies the versioned migrations.<br> 

⚠️ Do not run `kubectl apply` on a domain file or edit a generated ConfigMap in the cluster.