# TASK 5 - Common Values Coverage (dev)

## Summary

- Total mapping rows in scope: 127
- Migrated to commons: 101
- Excluded from commons: 26
- Excluded OBSOLETE: 3
- Excluded WORKLOAD_VALUE: 23

## Migrated to commons

| Source ConfigMap | Source Key | Target Path | Consumers | Note |
|---|---|---|---:|---|
| common-contact-data-db | DB_HOST_RW | commons.contactDataDb.dbHostRw | 2 | Referenced by multiple consumers |
| common-contact-data-db | DB_NAME | commons.contactDataDb.dbName | 3 | Referenced by multiple consumers |
| common-contact-data-db | DB_PORT | commons.contactDataDb.dbPort | 3 | Referenced by multiple consumers |
| common-contact-data-db | DB_SCHEMA | commons.contactDataDb.dbSchema | 3 | Referenced by multiple consumers |
| common-contact-data-db | DB_USE_SSL | commons.contactDataDb.dbUseSsl | 3 | Referenced by multiple consumers |
| common-event-store | EVENTSTORE_DB_HOST | commons.eventStore.eventstoreDbHost | 12 | Referenced by multiple consumers |
| common-event-store | EVENTSTORE_DB_NAME | commons.eventStore.eventstoreDbName | 11 | Referenced by multiple consumers |
| common-event-store | EVENTSTORE_DB_PORT | commons.eventStore.eventstoreDbPort | 12 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_ADMIN_CLIENT | commons.featureFlags.featureFlagAdminClient | 2 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_AGREEMENT_APPROVAL_POLICY_UPDATE | commons.featureFlags.featureFlagAgreementApprovalPolicyUpdate | 2 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_ASYNC_EXCHANGE | commons.featureFlags.featureFlagAsyncExchange | 4 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_ATTRIBUTE_CERTIFIED_DISCRETE | commons.featureFlags.featureFlagAttributeCertifiedDiscrete | 9 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_CLIENT_ASSERTION_STRICT_CLAIMS_VALIDATION | commons.featureFlags.featureFlagClientAssertionStrictClaimsValidation | 2 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_DPOP_CLIENT_ASSERTION_DEBUGGER | commons.featureFlags.featureFlagDpopClientAssertionDebugger | 2 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_PRODUCER_DASHBOARD | commons.featureFlags.featureFlagProducerDashboard | 4 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_SQL | commons.featureFlags.featureFlagSql | 23 | Referenced by multiple consumers |
| common-feature-flags | FEATURE_FLAG_TENANT_KIND_IN_RISK_ANALYSIS | commons.featureFlags.featureFlagTenantKindInRiskAnalysis | 2 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_HOST | commons.inAppNotificationDb.dbHost | 4 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_NAME | commons.inAppNotificationDb.dbName | 4 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_PORT | commons.inAppNotificationDb.dbPort | 4 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_SCHEMA | commons.inAppNotificationDb.dbSchema | 4 | Referenced by multiple consumers |
| common-in-app-notification-db | DB_USE_SSL | commons.inAppNotificationDb.dbUseSsl | 4 | Referenced by multiple consumers |
| common-kafka | AGREEMENT_TOPIC | commons.kafka.agreementTopic | 15 | Referenced by multiple consumers |
| common-kafka | API_TOKEN_AUDITING_TOPIC | commons.kafka.apiTokenAuditingTopic | 2 | Referenced by multiple consumers |
| common-kafka | APPLICATION_AUDIT_TOPIC | commons.kafka.applicationAuditTopic | 18 | Referenced by multiple consumers |
| common-kafka | ATTRIBUTE_TOPIC | commons.kafka.attributeTopic | 5 | Referenced by multiple consumers |
| common-kafka | AUTHORIZATION_TOPIC | commons.kafka.authorizationTopic | 18 | Referenced by multiple consumers |
| common-kafka | CATALOG_TOPIC | commons.kafka.catalogTopic | 16 | Referenced by multiple consumers |
| common-kafka | CONSUMER_TOKEN_AUDITING_TOPIC | commons.kafka.consumerTokenAuditingTopic | 2 | Referenced by multiple consumers |
| common-kafka | DELEGATION_TOPIC | commons.kafka.delegationTopic | 10 | Referenced by multiple consumers |
| common-kafka | EMAIL_DISPATCH_TOPIC | commons.kafka.emailDispatchTopic | 4 | Referenced by multiple consumers |
| common-kafka | ESERVICE_TEMPLATE_TOPIC | commons.kafka.eserviceTemplateTopic | 6 | Referenced by multiple consumers |
| common-kafka | KAFKA_BROKERS | commons.kafka.kafkaBrokers | 76 | Referenced by multiple consumers |
| common-kafka | PURPOSE_TEMPLATE_TOPIC | commons.kafka.purposeTemplateTopic | 5 | Referenced by multiple consumers |
| common-kafka | PURPOSE_TOPIC | commons.kafka.purposeTopic | 14 | Referenced by multiple consumers |
| common-kafka | TENANT_TOPIC | commons.kafka.tenantTopic | 9 | Referenced by multiple consumers |
| common-m2m-events-db | DB_HOST_RW | commons.m2mEventsDb.dbHostRw | 3 | Referenced by multiple consumers |
| common-m2m-events-db | DB_NAME | commons.m2mEventsDb.dbName | 3 | Referenced by multiple consumers |
| common-m2m-events-db | DB_PORT | commons.m2mEventsDb.dbPort | 3 | Referenced by multiple consumers |
| common-m2m-events-db | DB_SCHEMA | commons.m2mEventsDb.dbSchema | 3 | Referenced by multiple consumers |

## Excluded from commons

| Source ConfigMap | Source Key | Classification | Target Path | Consumers | Reason |
|---|---|---|---|---:|---|
| common-digest-tracking-db | DB_HOST_RO | OBSOLETE | obsolete.digestTrackingDb.dbHostRo | 0 | No active consumers in TASK 1 inventory; excluded from commons |
| common-kafka | ESERVICE_TEMPLATE_OUTBOUND_TOPIC | OBSOLETE | obsolete.kafka.eserviceTemplateOutboundTopic | 0 | No active consumers in TASK 1 inventory; excluded from commons |
| common-selfcare | SELFCARE_CONTRACTS_TOPIC | OBSOLETE | obsolete.selfcare.selfcareContractsTopic | 0 | No active consumers in TASK 1 inventory; excluded from commons |
| common-contact-data-db | DB_HOST_RO | WORKLOAD_VALUE | workload.contactDataDb.dbHostRo | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-digest-tracking-db | DB_HOST_RW | WORKLOAD_VALUE | workload.digestTrackingDb.dbHostRw | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-digest-tracking-db | DB_NAME | WORKLOAD_VALUE | workload.digestTrackingDb.dbName | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-digest-tracking-db | DB_PORT | WORKLOAD_VALUE | workload.digestTrackingDb.dbPort | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-digest-tracking-db | DB_SCHEMA | WORKLOAD_VALUE | workload.digestTrackingDb.dbSchema | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-digest-tracking-db | DB_USE_SSL | WORKLOAD_VALUE | workload.digestTrackingDb.dbUseSsl | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-feature-flags | FEATURE_FLAG_AOO_UO_ATTRIBUTES | WORKLOAD_VALUE | workload.featureFlags.featureFlagAooUoAttributes | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-feature-flags | FEATURE_FLAG_IMPROVED_PRODUCER_VERIFICATION_CLAIMS | WORKLOAD_VALUE | workload.featureFlags.featureFlagImprovedProducerVerificationClaims | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-feature-flags | FEATURE_FLAG_NEW_OPERATORS | WORKLOAD_VALUE | workload.featureFlags.featureFlagNewOperators | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-feature-flags | FEATURE_FLAG_PERSONAL_DATA_PREVENTION | WORKLOAD_VALUE | workload.featureFlags.featureFlagPersonalDataPrevention | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-feature-flags | FEATURE_FLAG_TENANT_EVENTS_V3 | WORKLOAD_VALUE | workload.featureFlags.featureFlagTenantEventsV3 | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-kafka | AGREEMENT_OUTBOUND_TOPIC | WORKLOAD_VALUE | workload.kafka.agreementOutboundTopic | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-kafka | CATALOG_OUTBOUND_TOPIC | WORKLOAD_VALUE | workload.kafka.catalogOutboundTopic | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-kafka | DELEGATION_OUTBOUND_TOPIC | WORKLOAD_VALUE | workload.kafka.delegationOutboundTopic | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-kafka | NOTIFICATION_CONFIG_TOPIC | WORKLOAD_VALUE | workload.kafka.notificationConfigTopic | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-kafka | PURPOSE_OUTBOUND_TOPIC | WORKLOAD_VALUE | workload.kafka.purposeOutboundTopic | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-kafka | TENANT_OUTBOUND_TOPIC | WORKLOAD_VALUE | workload.kafka.tenantOutboundTopic | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-m2m-events-db | DB_HOST_RO | WORKLOAD_VALUE | workload.m2mEventsDb.dbHostRo | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-selfcare | SELFCARE_BASE_URL | WORKLOAD_VALUE | workload.selfcare.selfcareBaseUrl | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-selfcare | SELFCARE_LOGIN_URL | WORKLOAD_VALUE | workload.selfcare.selfcareLoginUrl | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-services-urls | IN_APP_NOTIFICATION_MANAGER_URL | WORKLOAD_VALUE | workload.servicesUrls.inAppNotificationManagerUrl | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-services-urls | PII_VALIDATOR_URL | WORKLOAD_VALUE | workload.servicesUrls.piiValidatorUrl | 1 | Single-consumer or workload-specific value; intentionally left outside commons |
| common-tenant-kind-history-db | DB_HOST_RW | WORKLOAD_VALUE | workload.tenantKindHistoryDb.dbHostRw | 1 | Single-consumer or workload-specific value; intentionally left outside commons |

## Notes

- This report reflects TASK 3 approved mapping categories, not runtime adoption by consumers.
- Rows classified as COMMON_VALUE are the ones materialized into commons/dev/values-commons.yaml.
- Rows outside COMMON_VALUE remain intentionally out of commons in TASK 5.
