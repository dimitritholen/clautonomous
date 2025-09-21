---
allowed-tools: Read, Task, Glob, Grep
argument-hint: [optional-phase-filter]
description: Analyze PRD and execute next priority task using appropriate agent
model: sonnet
---

<instructions>
This command analyzes Product Requirements Documents and executes the next priority task using specialized agents.

Process:
1. Locate PRD analysis JSON file in docs/ directory
2. Identify highest priority incomplete task from current development phase
3. Map task type to appropriate specialized agent
4. Execute task using selected agent with full context
5. Provide clear status and next steps

Agent Selection Logic:
- Frontend/UI tasks → frontend-developer agent
- Backend/API tasks → backend-developer agent
- Database/schema tasks → database-engineer agent
- Infrastructure/deployment → devops-engineer agent
- Testing/QA tasks → qa-engineer agent
- Mixed/unclear tasks → most relevant primary agent
</instructions>

<task_analysis>
Analyze the PRD analysis JSON to identify:
- Current development phase and timeline
- Highest priority incomplete features (Must > Should > Could)
- Task dependencies and blocking relationships
- Required technical capabilities and expertise
- Success criteria and deliverables
</task_analysis>

<agent_mapping>
Map task characteristics to agents:

**Frontend Tasks:**
- UI/UX components and interfaces
- Client-side functionality
- User experience flows
- React/Vue/Angular components
- Styling and responsive design

**Backend Tasks:**
- Server-side logic and APIs
- Business logic implementation
- Authentication and authorization
- Data processing and validation
- Service integration

**Database Tasks:**
- Schema design and migrations
- Query optimization
- Data modeling
- Database administration
- Performance tuning

**DevOps Tasks:**
- Infrastructure setup
- CI/CD pipelines
- Deployment automation
- Monitoring and logging
- Security and compliance

**QA Tasks:**
- Test strategy and planning
- Automated test creation
- Quality assurance processes
- Performance testing
- Bug tracking and validation
</agent_mapping>

<execution_strategy>
1. **Discover PRD Analysis**: Find most recent prd-analysis.json or product-requirements-*.json
2. **Phase Assessment**: Determine current development phase and priorities
3. **Task Selection**: Choose highest priority incomplete task from current phase
4. **Agent Selection**: Map task type to specialized agent using capability matrix
5. **Context Preparation**: Gather relevant PRD sections, technical requirements, and constraints
6. **Agent Execution**: Launch appropriate agent with detailed task specification
7. **Progress Tracking**: Update task status and identify next dependencies
</execution_strategy>

<validation>
Before executing:
- Confirm PRD analysis file exists and is readable
- Validate task selection logic against priorities
- Ensure selected agent has necessary capabilities
- Check for blocking dependencies
- Verify project structure and requirements
</validation>

<output_format>
Provide clear status:
- Selected task name and priority score
- Chosen agent and rationale
- Task context and requirements
- Expected deliverables
- Estimated completion timeline
- Next steps and dependencies
</output_format>

Execute next priority development task from PRD analysis.
Phase filter: ${1:-"current"}