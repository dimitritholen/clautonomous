-- Additional schema for Orchestration Service
-- These tables extend the base schema for workflow-specific functionality

-- ====================
-- Workflows
-- ====================

CREATE TABLE IF NOT EXISTS workflows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    phase VARCHAR(50) NOT NULL CHECK (phase IN (
        'requirements_analysis', 'architecture_design', 'development',
        'testing', 'deployment', 'maintenance'
    )),
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN (
        'draft', 'in_progress', 'waiting_for_approval', 'approved',
        'rejected', 'paused', 'completed', 'failed', 'cancelled'
    )),
    current_step INTEGER DEFAULT 0,
    total_steps INTEGER DEFAULT 1,
    checkpoints JSONB DEFAULT '[]',
    configuration JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_workflows_project_id ON workflows(project_id);
CREATE INDEX idx_workflows_status ON workflows(status);
CREATE INDEX idx_workflows_phase ON workflows(phase);

-- ====================
-- Human Checkpoints and Approvals
-- ====================

CREATE TABLE IF NOT EXISTS approvals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    checkpoint_type VARCHAR(50) NOT NULL CHECK (checkpoint_type IN (
        'architecture_review', 'design_approval', 'code_review',
        'deployment_approval', 'release_approval', 'major_decision'
    )),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN (
        'pending', 'in_review', 'approved', 'rejected', 'expired'
    )),
    description TEXT NOT NULL,
    required_approvals INTEGER DEFAULT 1,
    current_approvals INTEGER DEFAULT 0,
    approvers JSONB DEFAULT '[]',
    reviewer VARCHAR(255), -- User ID
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    due_at TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_approvals_workflow_id ON approvals(workflow_id);
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_checkpoint_type ON approvals(checkpoint_type);

-- ====================
-- Workflow Decisions
-- ====================

CREATE TABLE IF NOT EXISTS workflow_decisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'technology_choice', 'architecture_pattern', 'deployment_strategy',
        'testing_approach', 'risk_mitigation', 'resource_allocation'
    )),
    description TEXT NOT NULL,
    options JSONB DEFAULT '[]',
    selected_option VARCHAR(255),
    reasoning TEXT,
    confidence NUMERIC(3,2) DEFAULT 0.0 CHECK (confidence >= 0.0 AND confidence <= 1.0),
    auto_decision BOOLEAN DEFAULT false,
    human_review_required BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    decided_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_decisions_workflow_id ON workflow_decisions(workflow_id);
CREATE INDEX idx_decisions_type ON workflow_decisions(type);
CREATE INDEX idx_decisions_auto ON workflow_decisions(auto_decision);

-- ====================
-- Workflow Events
-- ====================

CREATE TABLE IF NOT EXISTS workflow_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL,
    description TEXT,
    event_data JSONB DEFAULT '{}',
    triggered_by VARCHAR(255) NOT NULL, -- Agent or User ID
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_workflow_events_workflow_id ON workflow_events(workflow_id);
CREATE INDEX idx_workflow_events_type ON workflow_events(event_type);
CREATE INDEX idx_workflow_events_timestamp ON workflow_events(timestamp);

-- ====================
-- Task Dependencies
-- ====================

CREATE TABLE IF NOT EXISTS task_dependencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES orchestration_tasks(id) ON DELETE CASCADE,
    depends_on_task_id UUID NOT NULL REFERENCES orchestration_tasks(id) ON DELETE CASCADE,
    dependency_type VARCHAR(50) DEFAULT 'blocks' CHECK (dependency_type IN (
        'blocks', 'soft_dependency', 'resource_dependency'
    )),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(task_id, depends_on_task_id)
);

CREATE INDEX idx_task_dependencies_task_id ON task_dependencies(task_id);
CREATE INDEX idx_task_dependencies_depends_on ON task_dependencies(depends_on_task_id);

-- ====================
-- Agent Performance Tracking
-- ====================

CREATE TABLE IF NOT EXISTS agent_performance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES orchestration_tasks(id) ON DELETE CASCADE,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER,
    quality_score NUMERIC(3,2),
    success BOOLEAN,
    error_details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_agent_performance_agent_id ON agent_performance(agent_id);
CREATE INDEX idx_agent_performance_task_id ON agent_performance(task_id);
CREATE INDEX idx_agent_performance_start_time ON agent_performance(start_time);

-- ====================
-- Workflow Metrics
-- ====================

CREATE TABLE IF NOT EXISTS workflow_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
    total_duration_minutes INTEGER,
    average_task_duration_minutes NUMERIC(10,2),
    success_rate NUMERIC(3,2),
    bottlenecks JSONB DEFAULT '[]',
    efficiency_score NUMERIC(3,2),
    human_interventions INTEGER DEFAULT 0,
    quality_score NUMERIC(3,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_workflow_metrics_workflow_id ON workflow_metrics(workflow_id);
CREATE INDEX idx_workflow_metrics_created_at ON workflow_metrics(created_at);

-- ====================
-- Triggers
-- ====================

-- Update updated_at timestamp for workflows
CREATE TRIGGER update_workflows_updated_at BEFORE UPDATE ON workflows
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ====================
-- Views for Reporting
-- ====================

-- Workflow overview with project details
CREATE OR REPLACE VIEW workflow_overview AS
SELECT
    w.id as workflow_id,
    w.project_id,
    p.name as project_name,
    w.phase,
    w.status,
    w.current_step,
    w.total_steps,
    ROUND((w.current_step::NUMERIC / w.total_steps::NUMERIC) * 100, 2) as progress_percentage,
    w.created_at,
    w.started_at,
    w.completed_at,
    COUNT(t.id) as total_tasks,
    COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_tasks,
    COUNT(CASE WHEN t.status = 'failed' THEN 1 END) as failed_tasks,
    COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) as active_tasks
FROM workflows w
JOIN projects p ON w.project_id = p.id
LEFT JOIN orchestration_tasks t ON w.project_id = t.project_id
GROUP BY w.id, p.id;

-- Agent workload view
CREATE OR REPLACE VIEW agent_workload AS
SELECT
    a.id as agent_id,
    a.name as agent_name,
    a.type as agent_type,
    a.status,
    COUNT(t.id) as assigned_tasks,
    COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) as active_tasks,
    AVG(CASE WHEN t.actual_duration IS NOT NULL THEN t.actual_duration END) as avg_task_duration
FROM agents a
LEFT JOIN orchestration_tasks t ON a.id = t.assigned_to
GROUP BY a.id;

-- Task completion rate by type
CREATE OR REPLACE VIEW task_completion_stats AS
SELECT
    type as task_type,
    COUNT(*) as total_tasks,
    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
    COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_tasks,
    ROUND(
        COUNT(CASE WHEN status = 'completed' THEN 1 END)::NUMERIC /
        COUNT(*)::NUMERIC * 100, 2
    ) as completion_rate
FROM orchestration_tasks
GROUP BY type
ORDER BY completion_rate DESC;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Orchestration Service schema extensions created successfully!';
    RAISE NOTICE 'Added workflows, approvals, decisions, and performance tracking tables.';
    RAISE NOTICE 'Created helpful views for reporting and monitoring.';
END
$$;