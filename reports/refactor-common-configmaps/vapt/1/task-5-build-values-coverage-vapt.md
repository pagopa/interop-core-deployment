# TASK 5 - Common Values Coverage (vapt)

## Summary

- Total mapping rows in scope: 118
- Migrated to commons: 118
- Excluded from commons: 0

## Migrated to commons

| Source ConfigMap | Source Key | Target Path | Consumers | Note |
|---|---|---|---:|---|
| common-event-store | EVENTSTORE_DB_HOST | commons.eventStore.eventstoreDbHost | 12 | Referenced by multiple consumers |
| common-event-store | EVENTSTORE_DB_NAME | commons.eventStore.eventstoreDbName | 11 | Referenced by multiple consumers |
| common-event-store | EVENTSTORE_DB_PORT | commons.eventStore.eventstoreDbPort | 12 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_ADMIN_CLIENT | commons.featureFlags.featureFlagAdminClient | 9 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_AGREEMENT_APPROVAL_POLICY_UPDATE | commons.featureFlags.featureFlagAgreementApprovalPolicyUpdate | 2 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_ASYNC_EXCHANGE | commons.featureFlags.featureFlagAsyncExchange | 4 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_ATTRIBUTE_CERTIFIED_DISCRETE | commons.featureFlags.featureFlagAttributeCertifiedDiscrete | 9 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_CLIENT_ASSERTION_STRICT_CLAIMS_VALIDATION | commons.featureFlags.featureFlagClientAssertionStrictClaimsValidation | 2 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_DPOP_CLIENT_ASSERTION_DEBUGGER | commons.featureFlags.featureFlagDpopClientAssertionDebugger | 2 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_SQL | commons.featureFlags.featureFlagSql | 23 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_TENANT_KIND_IN_RISK_ANALYSIS | commons.featureFlags.featureFlagTenantKindInRiskAnalysis | 2 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_HOST | commons.inAppNotificationDb.dbHost | 4 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_NAME | commons.inAppNotificationDb.dbName | 4 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_PORT | commons.inAppNotificationDb.dbPort | 4 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_SCHEMA | commons.inAppNotificationDb.dbSchema | 4 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_USE_SSL | commons.inAppNotificationDb.dbUseSsl | 4 | Referenced by multiple consumers |
| common-kafka | AGREEMENT_TOPIC | commons.kafka.agreementTopic | 15 | Referenced by multiple consumers |
| common-kafka | API_TOKEN_AUDITING_TOPIC | commons.kafka.apiTokenAuditingTopic | 2 | Referenced by multiple consumers |
| common-kafka | APPLICATION_AUDIT_TOPIC | commons.kafka.applicationAuditTopic | 17 | Referenced by multiple consumers |
| common-kafka | ATTRIBUTE_TOPIC | commons.kafka.attributeTopic | 5 | Referenced by multiple consumers |
| common-kafka | AUTHORIZATION_TOPIC | commons.kafka.authorizationTopic | 18 | Referenced by multiple consumers |
| common-kafka | CATALOG_TOPIC | commons.kafka.catalogTopic | 16 | Referenced by multiple consumers |
| common-kafka | CONSUMER_TOKEN_AUDITING_TOPIC | commons.kafka.consumerTokenAuditingTopic | 2 | Referenced by multiple consumers |
| common-kafka | DELEGATION_TOPIC | commons.kafka.delegationTopic | 10 | Referenced by multiple consumers |
| common-kafka | EMAIL_DISPATCH_TOPIC | commons.kafka.emailDispatchTopic | 4 | Referenced by multiple consumers |
| common-kafka | ESERVICE_TEMPLATE_TOPIC | commons.kafka.eserviceTemplateTopic | 6 | Referenced by multiple consumers |
| common-kafka | KAFKA_BROKERS | commons.kafka.kafkaBrokers | 75 | Referenced by multiple consumers |
| common-kafka | PURPOSE_TEMPLATE_TOPIC | commons.kafka.purposeTemplateTopic | 5 | Referenced by multiple consumers |
| common-kafka | PURPOSE_TOPIC | commons.kafka.purposeTopic | 14 | Referenced by multiple consumers |
| common-kafka | TENANT_TOPIC | commons.kafka.tenantTopic | 9 | Referenced by multiple consumers |
| common-m2m-events-db | DB_HOST_RW | commons.m2mEventsDb.dbHostRw | 3 | Referenced by multiple consumers |
| common-m2m-events-db | DB_NAME | commons.m2mEventsDb.dbName | 3 | Referenced by multiple consumers |
| common-m2m-events-db | DB_PORT | commons.m2mEventsDb.dbPort | 3 | Referenced by multiple consumers |
| common-m2m-events-db | DB_SCHEMA | commons.m2mEventsDb.dbSchema | 3 | Referenced by multiple consumers |
| common-m2m-events-db | DB_USE_SSL | commons.m2mEventsDb.dbUseSsl | 3 | Referenced by multiple consumers |
| common-manual-archiving | GRACE_PERIOD_ARCHIVING_ESERVICE_DAYS | commons.manualArchiving.gracePeriodArchivingEserviceDays | 2 | Referenced by multiple consumers |
| common-read-model | READMODEL_DB_HOST | commons.readModel.readmodelDbHost | 40 | Referenced by multiple consumers |
| common-read-model | READMODEL_DB_NAME | commons.readModel.readmodelDbName | 40 | Referenced by multiple consumers |
| common-read-model | READMODEL_DB_PORT | commons.readModel.readmodelDbPort | 40 | Referenced by multiple consumers |
| common-read-model | READMODEL_READ_PREFERENCE | commons.readModel.readmodelReadPreference | 35 | Referenced by multiple consumers |

## Excluded from commons

| Source ConfigMap | Source Key | Classification | Target Path | Consumers | Reason |
|---|---|---|---|---:|---|
| - | - | - | - | - | - |

## Notes

- This report reflects TASK 3 approved mapping categories, not runtime adoption by consumers.
- COMMON_VALUE, WORKLOAD_VALUE and OBSOLETE rows are materialized into commons/vapt/values-commons.yaml, regardless of consumer count.
- Classifications are retained for historical reference; KEEP_AS_CONFIGMAP rows remain outside commons.
