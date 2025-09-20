# MerinBrew POS System

## Overview

MerinBrew is a comprehensive point-of-sale (POS) system designed for coffee shops and restaurants. The application provides a full-featured ordering system with customer-facing menu browsing and advanced administrative management capabilities including composite inventory items, recipe management, stock tracking, and payroll. It features a modern React frontend with shadcn/ui components, an Express.js backend, and Supabase PostgreSQL database with Drizzle ORM for data management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client uses a modern React stack with TypeScript and Vite for development. The UI is built with shadcn/ui components which provide a consistent design system based on Radix UI primitives and Tailwind CSS. The application follows a component-based architecture with:

- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React Query (TanStack Query) for server state and custom hooks for local state
- **Styling**: Tailwind CSS with CSS variables for theming
- **Forms**: React Hook Form with Zod validation
- **UI Components**: shadcn/ui component library built on Radix UI

The frontend is structured with separate pages for customer ordering and admin management, with protected routes for administrative functions.

### Backend Architecture
The server uses Express.js with TypeScript in ESM mode. The API follows RESTful conventions with:

- **Framework**: Express.js with middleware for JSON parsing, CORS, and request logging
- **Validation**: Zod schemas for request/response validation
- **Database Layer**: Drizzle ORM with type-safe queries
- **Authentication**: JWT-based authentication with role-based authorization
- **Error Handling**: Centralized error handling middleware

The server provides endpoints for menu management, ordering, inventory tracking, and user administration.

### Database Design
Supabase PostgreSQL database with Drizzle ORM provides type-safe database operations. The comprehensive schema includes:

- **Users**: Staff management with role-based permissions (admin, manager, cashier, barista)
- **Inventory Management**: Raw materials and composite items with recipe tracking
- **Recipes**: Component definitions for composite items with quantities and assembly rules
- **Stock Movements**: Complete tracking of inventory changes (receive, loss, damage, assembly)
- **Menu System**: Categories and items with composition tracking and automatic cost calculation
- **Orders**: Complete order management with items, status tracking, payment methods, and source tracking
- **Suppliers**: Vendor management with purchase orders and partial receipt support
- **Assembly Management**: Production tracking with progress monitoring and component consumption
- **Time Tracking**: Staff clock-in/out with overtime calculation
- **Payroll**: Basic payroll runs with time entry integration
- **Expenses**: General expense tracking with categorization
- **System Configuration**: Configurable settings for inventory valuation methods

The database uses UUID primary keys and includes proper foreign key relationships with cascading constraints.

### Authentication System
Basic session-based authentication with user roles and permissions. The system supports different staff roles with varying access levels:

- Admin: Full system access
- Manager: Operations and reporting access  
- Cashier: POS and order management
- Barista: Order preparation and status updates

### Component Architecture
The application uses a modular component structure:

- **UI Components**: Reusable shadcn/ui components in `/components/ui/`
- **Business Components**: Application-specific components like cart, checkout, menu items
- **Layout Components**: Navigation, sidebars, and page layouts
- **Page Components**: Route-level components for different application sections

### Development Tools
- **Build Tool**: Vite for fast development and optimized production builds
- **Type Safety**: TypeScript throughout the application with strict settings
- **Database Migrations**: Drizzle Kit for schema management
- **Development Enhancements**: Replit-specific plugins for enhanced development experience

## External Dependencies

### Core Framework Dependencies
- **Frontend**: React 18 with TypeScript, Vite build tool
- **Backend**: Express.js with TypeScript in ESM mode
- **Database**: PostgreSQL with Supabase cloud hosting
- **ORM**: Drizzle ORM for type-safe database operations

### UI and Styling
- **Component Library**: Radix UI primitives with shadcn/ui components
- **Styling**: Tailwind CSS with PostCSS for processing
- **Icons**: Lucide React for consistent iconography
- **Fonts**: Google Fonts integration (Inter, Open Sans, etc.)

### Data Management
- **Server State**: TanStack React Query for API state management
- **Forms**: React Hook Form with Hookform Resolvers
- **Validation**: Zod for runtime type validation and schema definition
- **Date Handling**: date-fns for date manipulation and formatting

### Authentication and Security
- **Password Hashing**: bcrypt for secure password storage
- **Session Management**: connect-pg-simple for PostgreSQL session storage
- **Input Sanitization**: Built into Zod validation schemas

### Development and Build Tools
- **Database Tools**: Drizzle Kit for migrations and schema management
- **Build Process**: ESBuild for server bundling, Vite for client bundling
- **Development Server**: Express with Vite middleware integration
- **Replit Integration**: Cartographer and dev banner plugins for Replit environment

### Utility Libraries
- **Styling Utilities**: class-variance-authority and clsx for conditional styling
- **UUID Generation**: Node.js crypto module for unique identifiers
- **Currency Formatting**: Intl API for Philippine Peso formatting
- **Command Palette**: cmdk for search and navigation interfaces