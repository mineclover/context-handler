# Code Style and Conventions

## TypeScript Configuration
- **Strict Mode**: Enabled with comprehensive type checking
- **Target**: ES2020 with DOM libraries
- **Module System**: ESNext with bundler resolution
- **JSX**: React JSX transform
- **Linting Rules**:
  - No unused locals
  - No unused parameters  
  - No fallthrough cases in switches

## Naming Conventions
- **Files**: kebab-case (e.g., `context-handler`)
- **Components**: PascalCase (e.g., `App.tsx`)
- **Variables/Functions**: camelCase
- **Constants**: UPPER_SNAKE_CASE
- **Types/Interfaces**: PascalCase

## Rust Conventions (Backend)
- **Package Name**: Snake_case (`context_handler_lib`)
- **Functions**: snake_case
- **Types**: PascalCase
- **Constants**: SCREAMING_SNAKE_CASE
- **Edition**: 2021

## Project Structure Patterns
- React components in `src/` directory
- Rust backend in `src-tauri/src/`
- Configuration files at project root
- Static assets in `public/` and `src/assets/`

## Import Style
- ES modules with `.ts/.tsx` extensions allowed
- Absolute imports preferred for clarity
- Group imports: external libraries, then internal modules

## Code Quality Standards
- Strict TypeScript checking enabled
- No any types without explicit reasoning
- Comprehensive error handling
- Consistent indentation and formatting