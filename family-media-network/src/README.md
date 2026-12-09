# Source modules

This directory defines the boundaries for future server-side code. The current standalone entry point remains `../server.js`; do not build a parallel app here.

Move code into these folders only in small steps that preserve public routes and include tests:

- `config/` — environment parsing and non-secret configuration
- `middleware/` — reusable Express middleware
- `routes/` — HTTP route registration
- `services/` — business operations and external integrations
- `utils/` — small shared helpers
