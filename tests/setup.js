/**
 * Se carga con `node --test --require ./tests/setup.js`.
 * src/config/env.js valida los secretos al importarse y hace process.exit(1)
 * si faltan, así que hay que definirlos ANTES de cualquier require de src/.
 * Son valores exclusivos de pruebas (>= 32 caracteres y distintos entre sí).
 */
process.env.NODE_ENV = 'test';
process.env.API_KEY = 'test-api-key-0123456789abcdef0123456789abcdef';
process.env.NOTIFICATIONS_JWT_SECRET = 'test-jwt-secret-0123456789abcdef0123456789ab';
process.env.NOTIFICATIONS_JWT_ISSUER = 'it-backend';
process.env.NOTIFICATIONS_JWT_AUDIENCE = 'it-notifications';
