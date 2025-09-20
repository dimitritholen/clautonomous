---
description: Initialize new project with appropriate structure and configuration
argument-hint: [project name and type]
allowed-tools: Write, Bash, Glob
model: sonnet
---

Create new project structure based on type and requirements.

Detect or prompt for project type:

- **Web application**: Frontend/backend structure with modern tooling
- **CLI tool**: Command structure with argument parsing
- **Library/package**: Module structure with documentation and tests
- **Mobile app**: Platform-specific structure and dependencies
- **Game**: Asset organization and engine-specific patterns

Input: $ARGUMENTS (format: "project-name [type]")

Create:

- Appropriate directory structure for project type
- Configuration files for development tools
- Basic documentation (README, contributing guidelines)
- Development environment setup (package files, Docker, etc.)
- Initial code scaffolding with best practices
- Testing framework setup

Generate starter code following current best practices for chosen technology.
Include development workflow and deployment considerations.
