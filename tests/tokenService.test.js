const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const config = require('../src/config/env');
const { verifyNotificationToken } = require('../src/services/tokenService');

const sign = (payload, opts = {}, secret = config.jwtSecret) =>
    jwt.sign(payload, secret, {
        algorithm: 'HS256', issuer: config.jwtIssuer, audience: config.jwtAudience, expiresIn: '5m', ...opts,
    });

const codeOf = (fn) => {
    try { fn(); } catch (e) { return e.code; }
    return 'NO_ERROR';
};

describe('verifyNotificationToken', () => {
    it('devuelve tenant y userId de un token válido', () => {
        const res = verifyNotificationToken(sign({ tenant: 'ITRENTAS', sub: '15' }));
        assert.equal(res.tenant, 'ITRENTAS');
        assert.equal(res.userId, '15');
        assert.equal(typeof res.exp, 'number');
    });

    it('TOKEN_MISSING sin token', () => {
        assert.equal(codeOf(() => verifyNotificationToken()), 'TOKEN_MISSING');
        assert.equal(codeOf(() => verifyNotificationToken(123)), 'TOKEN_MISSING');
    });

    it('TOKEN_EXPIRED si ya venció', () => {
        const token = sign({ tenant: 't', sub: '1' }, { expiresIn: -10 });
        assert.equal(codeOf(() => verifyNotificationToken(token)), 'TOKEN_EXPIRED');
    });

    it('TOKEN_INVALID con firma, issuer o audience equivocados', () => {
        const p = { tenant: 't', sub: '1' };
        assert.equal(codeOf(() => verifyNotificationToken(sign(p, {}, 'otra-clave-0123456789abcdef0123456789'))), 'TOKEN_INVALID');
        assert.equal(codeOf(() => verifyNotificationToken(sign(p, { issuer: 'otro' }))), 'TOKEN_INVALID');
        assert.equal(codeOf(() => verifyNotificationToken(sign(p, { audience: 'otro' }))), 'TOKEN_INVALID');
    });

    it('TOKEN_INVALID si el token usa alg none', () => {
        const token = jwt.sign({ tenant: 't', sub: '1' }, null, { algorithm: 'none' });
        assert.equal(codeOf(() => verifyNotificationToken(token)), 'TOKEN_INVALID');
    });

    it('TOKEN_INVALID si faltan claims o tienen formato inseguro', () => {
        assert.equal(codeOf(() => verifyNotificationToken(sign({ sub: '1' }))), 'TOKEN_INVALID');
        assert.equal(codeOf(() => verifyNotificationToken(sign({ tenant: 't', sub: 15 }))), 'TOKEN_INVALID');
        assert.equal(codeOf(() => verifyNotificationToken(sign({ tenant: '$where', sub: '1' }))), 'TOKEN_INVALID');
    });
});
