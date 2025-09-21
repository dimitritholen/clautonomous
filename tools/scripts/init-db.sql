-- Ultrathink Database Initialization Script
-- PostgreSQL schema for the autonomous AI development platform

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ====================
-- Users and Authentication
-- ====================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('admin', 'user', 'viewer')),
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- ====================
-- Projects and PRDs
-- ====================

CREATE TABLE project_requirement_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content TEXT NOT NULL,
    format VARCHAR(50) DEFAULT 'text' CHECK (format IN ('text', 'markdown', 'pdf', 'audio_transcript')),
    metadata JSONB DEFAULT '{}',
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_prd_user_id ON project_requirement_documents(user_id);
CREATE INDEX idx_prd_uploaded_at ON project_requirement_documents(uploaded_at);

CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    prd_id UUID NOT NULL REFERENCES project_requirement_documents(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'created' CHECK (status IN (
        'created', 'analyzing_requirements', 'planning', 'in_development',
        'testing', 'deployment', 'completed', 'failed', 'cancelled'
    )),
    requirements JSONB DEFAULT '[]',
    tech_stack JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_prd_id ON projects(prd_id);

-- ====================
-- Orchestration and Tasks
-- ====================

CREATE TABLE orchestration_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'requirement_analysis', 'architecture_design', 'code_generation',
        'testing', 'deployment', 'review', 'human_checkpoint'
    )),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN (
        'pending', 'in_progress', 'waiting_for_dependencies',
        'blocked', 'completed', 'failed', 'cancelled'
    )),
    priority INTEGER DEFAULT 0,
    assigned_to VARCHAR(255), -- Agent ID
    dependencies JSONB DEFAULT '[]',
    input JSONB DEFAULT '{}',
    output JSONB DEFAULT '{}',
    progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    estimated_duration INTEGER, -- minutes
    actual_duration INTEGER, -- minutes
    error JSONB DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_tasks_project_id ON orchestration_tasks(project_id);
CREATE INDEX idx_tasks_status ON orchestration_tasks(status);
CREATE INDEX idx_tasks_type ON orchestration_tasks(type);
CREATE INDEX idx_tasks_assigned_to ON orchestration_tasks(assigned_to);

-- ====================
-- Agents
-- ====================

CREATE TABLE agents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'orchestrator', 'requirements_analyst', 'architect', 'frontend_developer',
        'backend_developer', 'database_engineer', 'qa_engineer', 'devops_engineer', 'ui_designer'
    )),
    capabilities JSONB DEFAULT '[]',
    status VARCHAR(50) DEFAULT 'idle' CHECK (status IN ('idle', 'busy', 'error', 'maintenance')),
    current_task UUID REFERENCES orchestration_tasks(id),
    performance JSONB DEFAULT '{}',
    configuration JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_agents_type ON agents(type);
CREATE INDEX idx_agents_status ON agents(status);

-- ====================
-- Development Artifacts
-- ====================

CREATE TABLE artifacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES orchestration_tasks(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'source_code', 'test_file', 'configuration', 'documentation',
        'schema', 'deployment_manifest', 'design_asset'
    )),
    name VARCHAR(255) NOT NULL,
    path VARCHAR(500) NOT NULL,
    content TEXT,
    metadata JSONB DEFAULT '{}',
    version VARCHAR(50) DEFAULT '1.0.0',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by VARCHAR(255) NOT NULL -- Agent ID
);

CREATE INDEX idx_artifacts_project_id ON artifacts(project_id);
CREATE INDEX idx_artifacts_task_id ON artifacts(task_id);
CREATE INDEX idx_artifacts_type ON artifacts(type);

-- ====================
-- Event Sourcing
-- ====================

CREATE TABLE domain_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(255) NOT NULL,
    aggregate_id UUID NOT NULL,
    aggregate_type VARCHAR(100) NOT NULL,
    data JSONB NOT NULL,
    metadata JSONB DEFAULT '{}',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX idx_events_aggregate ON domain_events(aggregate_id, aggregate_type);
CREATE INDEX idx_events_type ON domain_events(event_type);
CREATE INDEX idx_events_timestamp ON domain_events(timestamp);

-- ====================
-- Progress Monitoring
-- ====================

CREATE TABLE progress_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    overall_progress INTEGER DEFAULT 0 CHECK (overall_progress >= 0 AND overall_progress <= 100),
    task_breakdown JSONB DEFAULT '[]',
    estimated_completion TIMESTAMP WITH TIME ZONE,
    quality_score NUMERIC(3,2) DEFAULT 0.0 CHECK (quality_score >= 0.0 AND quality_score <= 1.0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_progress_project_id ON progress_metrics(project_id);
CREATE INDEX idx_progress_created_at ON progress_metrics(created_at);

-- ====================
-- Chat Interface
-- ====================

CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    type VARCHAR(50) DEFAULT 'user' CHECK (type IN ('user', 'system', 'agent')),
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    author_id VARCHAR(255) NOT NULL -- User ID or Agent ID
);

CREATE INDEX idx_chat_project_id ON chat_messages(project_id);
CREATE INDEX idx_chat_timestamp ON chat_messages(timestamp);
CREATE INDEX idx_chat_author ON chat_messages(author_id);

-- ====================
-- Performance Metrics
-- ====================

CREATE TABLE performance_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_name VARCHAR(100) NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    cpu NUMERIC(5,2),
    memory NUMERIC(10,2),
    active_connections INTEGER,
    requests_per_second NUMERIC(10,2),
    error_rate NUMERIC(5,4),
    response_time NUMERIC(10,2)
);

CREATE INDEX idx_perf_service ON performance_metrics(service_name);
CREATE INDEX idx_perf_timestamp ON performance_metrics(timestamp);

-- ====================
-- Audit Logging
-- ====================

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    details JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id);

-- ====================
-- Functions and Triggers
-- ====================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agents_updated_at BEFORE UPDATE ON agents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ====================
-- Seed Data
-- ====================

-- Create default admin user (password: 'admin123')
INSERT INTO users (email, name, password_hash, role) VALUES
('admin@ultrathink.dev', 'System Administrator', '$2b$10$8JCRvOqXa8YYThJHVm.xLOqWp8uOh5QkY9yCNvgCrzEGQVBtfH5QK', 'admin');

-- Create default agents
INSERT INTO agents (name, type, capabilities, status, performance, configuration) VALUES
('Master Orchestrator', 'orchestrator', '["project_management", "task_distribution", "decision_making"]', 'idle', '{"tasks_completed": 0, "success_rate": 1.0}', '{}'),
('Requirements Analyst', 'requirements_analyst', '["text_analysis", "requirement_extraction", "validation"]', 'idle', '{"tasks_completed": 0, "success_rate": 1.0}', '{}'),
('System Architect', 'architect', '["system_design", "technology_selection", "architecture_planning"]', 'idle', '{"tasks_completed": 0, "success_rate": 1.0}', '{}'),
('Frontend Developer', 'frontend_developer', '["react", "typescript", "ui_development"]', 'idle', '{"tasks_completed": 0, "success_rate": 1.0}', '{}'),
('Backend Developer', 'backend_developer', '["nodejs", "express", "api_development"]', 'idle', '{"tasks_completed": 0, "success_rate": 1.0}', '{}');

-- Create sample PRD for testing
INSERT INTO project_requirement_documents (title, description, content, user_id)
SELECT
    'Sample Todo App',
    'A simple todo application for testing the Ultrathink platform',
    'Build a todo application with the following features:
1. User can add new tasks
2. User can mark tasks as complete
3. User can delete tasks
4. User can filter tasks (all, active, completed)
5. Tasks should persist in local storage

Technical requirements:
- Use React for the frontend
- Implement responsive design
- Add basic styling
- Include unit tests',
    id
FROM users WHERE email = 'admin@ultrathink.dev';

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO ultrathink;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO ultrathink;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Ultrathink database initialized successfully!';
    RAISE NOTICE 'Default admin user: admin@ultrathink.dev / admin123';
    RAISE NOTICE 'Database ready for use.';
END
$$;