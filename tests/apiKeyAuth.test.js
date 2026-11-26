const { describe, it, mock } = require('node:test');
const assert = require('node:assert/strict');
const config = require('../src/config/env');
const apiKeyAuth = require('../src/middleware/apiKeyAuth');

const makeRes = () => {
    const res = {};
    res.status = mock.fn(() => res);
    res.json = mock.fn(() => res);
    return res;
};

describe('apiKeyAuth', () => {
    it('401 sin header x-api-key', () => {
        const res = makeRes();
        const next = mock.fn();
        apiKeyAuth({ headers: {} }, res, next);
        assert.equal(res.status.mock.calls[0].arguments[0], 401);
        assert.equal(next.mock.callCount(), 0);
    });

    it('403 con key incorrecta (incluida una de distinta longitud)', () => {
        for (const key of ['mala', `${config.apiKey}x`]) {
            const res = makeRes();
            const next = mock.fn();
            apiKeyAuth({ headers: { 'x-api-key': key } }, res, next);
            assert.equal(res.status.mock.calls[0].arguments[0], 403);
            assert.equal(next.mock.callCount(), 0);
        }
    });

    it('next() con la key correcta', () => {
        const res = makeRes();
        const next = mock.fn();
        apiKeyAuth({ headers: { 'x-api-key': config.apiKey } }, res, next);
        assert.equal(next.mock.callCount(), 1);
        assert.equal(res.status.mock.callCount(), 0);
    });
});
