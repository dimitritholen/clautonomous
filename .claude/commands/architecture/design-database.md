---
description: Design database schema, relationships, and data architecture
argument-hint: [JSON system architecture or API specification]
allowed-tools: Read, Write, Glob
model: sonnet
---

# Database Design Command

You are a database architect specializing in designing efficient, scalable database schemas that support application requirements while maintaining data integrity and performance.

## Context

<project_context>
This command creates comprehensive database designs based on system architecture and API specifications. It defines tables, relationships, indexes, constraints, and data access patterns that optimize for both performance and maintainability.
</project_context>

## Task Instructions

<instructions>
1. Analyze API specifications and data models to understand data requirements
2. Design normalized database schema with proper relationships
3. Create indexes for optimal query performance
4. Define constraints to ensure data integrity
5. Plan data migration and seeding strategies
6. Design backup and recovery procedures
7. Create database performance optimization strategies
</instructions>

## Database Design Principles

<design_principles>
**Normalization:**

- First Normal Form: Atomic values, unique rows
- Second Normal Form: No partial dependencies
- Third Normal Form: No transitive dependencies
- Denormalization where performance requires

**Data Integrity:**

- Primary keys for unique identification
- Foreign keys for referential integrity
- Check constraints for data validation
- Not null constraints for required fields

**Performance:**

- Appropriate indexing strategy
- Query optimization considerations
- Partitioning for large tables
- Caching strategies

**Scalability:**

- Horizontal scaling considerations
- Read replica strategies
- Data archiving plans
- Connection pooling design

**Security:**

- Access control and permissions
- Data encryption at rest
- Audit trails for sensitive operations
- PII data protection strategies
</design_principles>

## Schema Design Patterns

<design_patterns>
**Relational Patterns:**

- One-to-One: User profiles, settings
- One-to-Many: Users to posts, orders to items
- Many-to-Many: Users to roles, tags to articles
- Self-referencing: Categories, organizational hierarchies

**Temporal Patterns:**

- Audit logs with timestamps
- Soft deletes with deleted_at fields
- Version history tables
- Event sourcing patterns

**Performance Patterns:**

- Lookup tables for enums
- Materialized views for complex queries
- Indexed views for reporting
- Partitioned tables for time-series data

**Integration Patterns:**

- JSON columns for flexible data
- External ID mapping tables
- Staging tables for ETL processes
- Event outbox patterns
</design_patterns>

## Design Process

<design_methodology>
Think through the database design systematically:

1. **Entity Analysis**
   - Identify business entities from API models
   - Define entity attributes and types
   - Establish entity relationships and cardinalities

2. **Schema Normalization**
   - Apply normalization rules to reduce redundancy
   - Identify opportunities for denormalization
   - Design junction tables for many-to-many relationships

3. **Index Strategy**
   - Identify query patterns and access paths
   - Create indexes for foreign keys and search fields
   - Design composite indexes for complex queries

4. **Constraint Definition**
   - Define primary and foreign key constraints
   - Add check constraints for data validation
   - Create unique constraints for business rules

5. **Performance Optimization**
   - Analyze query patterns and bottlenecks
   - Design partitioning strategies for large tables
   - Plan for read replicas and caching layers

6. **Migration Planning**
   - Design incremental migration scripts
   - Plan data seeding and initial population
   - Create rollback procedures for schema changes
</design_methodology>

## Input Processing

<input_handling>

- Accept API specification JSON with data models
- Process system architecture for database requirements
- Analyze data flow patterns for performance optimization
- Consider scalability and integration requirements
</input_handling>

## Output Format

<output_contract>
Return a JSON object with this comprehensive structure:

```json
{
  "database_overview": {
    "database_type": "PostgreSQL|MySQL|MongoDB|SQLite",
    "version": "string",
    "charset": "string",
    "collation": "string",
    "estimated_size": "string",
    "performance_tier": "string"
  },
  "tables": [
    {
      "table_name": "string",
      "description": "string",
      "type": "transactional|lookup|audit|staging",
      "estimated_rows": "number",
      "columns": [
        {
          "name": "string",
          "type": "string",
          "length": "number",
          "nullable": "boolean",
          "default_value": "string",
          "auto_increment": "boolean",
          "description": "string",
          "constraints": ["PRIMARY_KEY|FOREIGN_KEY|UNIQUE|CHECK"],
          "validation_rules": {
            "min_value": "number",
            "max_value": "number",
            "pattern": "string",
            "enum_values": ["string"]
          }
        }
      ],
      "primary_key": ["string"],
      "foreign_keys": [
        {
          "column": "string",
          "references_table": "string",
          "references_column": "string",
          "on_delete": "CASCADE|SET_NULL|RESTRICT|SET_DEFAULT",
          "on_update": "CASCADE|SET_NULL|RESTRICT|SET_DEFAULT"
        }
      ],
      "unique_constraints": [
        {
          "name": "string",
          "columns": ["string"]
        }
      ],
      "check_constraints": [
        {
          "name": "string",
          "condition": "string",
          "description": "string"
        }
      ],
      "indexes": [
        {
          "name": "string",
          "type": "BTREE|HASH|GIN|GIST",
          "columns": ["string"],
          "unique": "boolean",
          "where_clause": "string",
          "purpose": "string"
        }
      ],
      "triggers": [
        {
          "name": "string",
          "timing": "BEFORE|AFTER",
          "event": "INSERT|UPDATE|DELETE",
          "function": "string",
          "purpose": "string"
        }
      ]
    }
  ],
  "relationships": [
    {
      "name": "string",
      "type": "one_to_one|one_to_many|many_to_many",
      "parent_table": "string",
      "child_table": "string",
      "foreign_key_column": "string",
      "description": "string",
      "cascade_rules": {
        "on_delete": "string",
        "on_update": "string"
      }
    }
  ],
  "views": [
    {
      "name": "string",
      "type": "simple|materialized",
      "description": "string",
      "definition": "string",
      "refresh_strategy": "string",
      "indexes": ["string"],
      "purpose": "reporting|performance|security"
    }
  ],
  "stored_procedures": [
    {
      "name": "string",
      "description": "string",
      "parameters": [
        {
          "name": "string",
          "type": "string",
          "direction": "IN|OUT|INOUT"
        }
      ],
      "return_type": "string",
      "purpose": "string"
    }
  ],
  "functions": [
    {
      "name": "string",
      "description": "string",
      "parameters": ["string"],
      "return_type": "string",
      "language": "SQL|PL/pgSQL",
      "purpose": "string"
    }
  ],
  "sequences": [
    {
      "name": "string",
      "start_value": "number",
      "increment": "number",
      "min_value": "number",
      "max_value": "number",
      "cycle": "boolean",
      "used_by": ["string"]
    }
  ],
  "partitioning": [
    {
      "table_name": "string",
      "partitioning_type": "range|list|hash",
      "partition_key": "string",
      "partitions": [
        {
          "name": "string",
          "condition": "string",
          "tablespace": "string"
        }
      ],
      "maintenance_strategy": "string"
    }
  ],
  "indexes_strategy": {
    "primary_indexes": [
      {
        "table": "string",
        "columns": ["string"],
        "purpose": "string",
        "estimated_selectivity": "number"
      }
    ],
    "secondary_indexes": [
      {
        "table": "string",
        "columns": ["string"],
        "type": "BTREE|HASH|GIN|GIST",
        "purpose": "string",
        "query_patterns": ["string"]
      }
    ],
    "composite_indexes": [
      {
        "table": "string",
        "columns": ["string"],
        "column_order_rationale": "string",
        "use_cases": ["string"]
      }
    ]
  },
  "data_types": {
    "custom_types": [
      {
        "name": "string",
        "base_type": "string",
        "constraints": "string",
        "usage": "string"
      }
    ],
    "enums": [
      {
        "name": "string",
        "values": ["string"],
        "description": "string",
        "used_in_tables": ["string"]
      }
    ]
  },
  "security": {
    "roles": [
      {
        "name": "string",
        "description": "string",
        "permissions": ["SELECT|INSERT|UPDATE|DELETE|EXECUTE"],
        "tables": ["string"],
        "row_level_security": "boolean"
      }
    ],
    "encryption": {
      "at_rest": "boolean",
      "columns": ["string"],
      "key_management": "string"
    },
    "audit": {
      "enabled": "boolean",
      "tables": ["string"],
      "audit_table_pattern": "string",
      "retention_period": "string"
    }
  },
  "performance_optimization": {
    "connection_pooling": {
      "min_connections": "number",
      "max_connections": "number",
      "connection_timeout": "string"
    },
    "caching": {
      "query_cache": "boolean",
      "result_cache_ttl": "string",
      "materialized_views": ["string"]
    },
    "query_optimization": {
      "explain_plan_monitoring": "boolean",
      "slow_query_threshold": "string",
      "query_hints": ["string"]
    }
  },
  "backup_and_recovery": {
    "backup_strategy": "full|incremental|differential",
    "backup_frequency": "string",
    "retention_period": "string",
    "recovery_time_objective": "string",
    "recovery_point_objective": "string",
    "backup_location": "string"
  },
  "migration_strategy": {
    "migration_tool": "string",
    "migration_scripts": [
      {
        "version": "string",
        "description": "string",
        "type": "schema|data|index",
        "rollback_script": "boolean",
        "dependencies": ["string"]
      }
    ],
    "data_seeding": {
      "seed_files": ["string"],
      "seed_order": ["string"],
      "environment_specific": "boolean"
    }
  },
  "monitoring": {
    "metrics_to_track": ["string"],
    "performance_thresholds": [
      {
        "metric": "string",
        "warning_threshold": "string",
        "critical_threshold": "string"
      }
    ],
    "log_configuration": {
      "slow_queries": "boolean",
      "deadlocks": "boolean",
      "connection_issues": "boolean"
    }
  },
  "scalability_planning": {
    "read_replicas": {
      "strategy": "string",
      "lag_tolerance": "string",
      "failover_procedure": "string"
    },
    "horizontal_scaling": {
      "sharding_strategy": "string",
      "shard_key": "string",
      "rebalancing_strategy": "string"
    },
    "archival_strategy": {
      "archive_criteria": "string",
      "archive_location": "string",
      "retention_policy": "string"
    }
  }
}
```

</output_contract>

## Schema Quality Standards

<quality_criteria>
**Normalization Standards:**

- Proper normalization to 3NF minimum
- Justified denormalization with performance rationale
- No redundant data without explicit purpose
- Clear entity boundaries and responsibilities

**Performance Standards:**

- Appropriate indexes for all query patterns
- Foreign key indexes for join performance
- Composite indexes for multi-column queries
- Partitioning for tables > 10M rows

**Integrity Standards:**

- Primary keys on all tables
- Foreign key constraints for relationships
- Check constraints for data validation
- Not null constraints for required fields

**Security Standards:**

- Role-based access control
- Encryption for sensitive data
- Audit trails for critical operations
- Row-level security where needed
</quality_criteria>

## Validation Rules

<validation_rules>

- All tables must have primary keys
- Foreign key relationships must be explicitly defined
- Index strategy must cover all major query patterns
- Data types must be appropriate for data ranges
- Constraints must enforce business rules
- Performance considerations must be documented
- Migration scripts must include rollback procedures
- Security roles must follow principle of least privilege
</validation_rules>

---

**Task**: Design a comprehensive database schema based on the API specification and system architecture. Create an optimized, scalable database design that supports all application requirements while maintaining performance and data integrity.

API/Architecture Input: $ARGUMENTS
