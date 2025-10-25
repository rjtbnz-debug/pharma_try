# pharma_try

A monorepo for the pharma_try application using Yarn workspaces.

## Repository Structure

This is a monorepo containing multiple packages organized under the `packages/` directory:

```
pharma_try/
├── packages/
│   ├── backend/          # Backend service
│   ├── web-admin/        # Web admin interface
│   ├── mobile/           # Mobile client
│   └── shared-config/    # Shared configuration and utilities
├── .husky/               # Git hooks
├── tsconfig.base.json    # Base TypeScript configuration
├── .eslintrc.json        # ESLint configuration
└── .prettierrc.json      # Prettier configuration
```

## Workspace Layout

- **@pharma-try/backend** - Backend service package
- **@pharma-try/web-admin** - Web admin interface package
- **@pharma-try/mobile** - Mobile client package
- **@pharma-try/shared-config** - Shared configuration and utilities

## Prerequisites

- Node.js >= 18.0.0
- Yarn >= 1.22.0

## Getting Started

### Install Dependencies

Install all dependencies for the monorepo and link workspace packages:

```bash
yarn install
```

This will:

- Install all root-level dependencies
- Install dependencies for each workspace package
- Link workspace packages together

### Available Scripts

#### Root-level Commands

- `yarn install:all` - Install all dependencies (alias for yarn install)
- `yarn lint` - Run ESLint across all packages
- `yarn lint:fix` - Run ESLint and automatically fix issues
- `yarn format` - Format all files with Prettier
- `yarn format:check` - Check if files are formatted correctly
- `yarn typecheck` - Run TypeScript type checking across all packages
- `yarn clean` - Clean build artifacts from all packages

#### Per-package Commands

Each package supports the following scripts:

- `yarn workspace @pharma-try/backend <command>` - Run command in backend package
- `yarn workspace @pharma-try/web-admin <command>` - Run command in web-admin package
- `yarn workspace @pharma-try/mobile <command>` - Run command in mobile package
- `yarn workspace @pharma-try/shared-config <command>` - Run command in shared-config package

Available package commands:

- `build` - Build the package
- `dev` - Run in development mode
- `typecheck` - Run TypeScript type checking
- `clean` - Clean build artifacts

## Development Workflow

### Making Changes

1. Make your changes in the appropriate package(s)
2. Run linting: `yarn lint:fix`
3. Run formatting: `yarn format`
4. Run type checking: `yarn typecheck`
5. Commit your changes (pre-commit hooks will run automatically)

### Git Hooks

This repository uses Husky for Git hooks:

- **pre-commit**: Runs lint-staged to lint and format staged files
- **pre-push**: Runs linting and type checking before pushing

## Code Quality Tools

### TypeScript

All packages extend from a base TypeScript configuration (`tsconfig.base.json`) that enforces strict type checking.

### ESLint

ESLint is configured with:

- TypeScript support
- Prettier integration
- Recommended rules for modern JavaScript/TypeScript

### Prettier

Prettier is configured for consistent code formatting across the entire monorepo.

## Contributing

1. Create a feature branch from `main`
2. Make your changes following the code style guidelines
3. Ensure all linting and type checking passes
4. Commit your changes with descriptive commit messages
5. Push your branch and create a pull request
