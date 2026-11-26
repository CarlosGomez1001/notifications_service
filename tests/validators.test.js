const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { asId, asIdList, parseNotificationBody } = require('../src/utils/validators');

describe('asId', () => {
    it('acepta strings y números con formato seguro', () => {
        assert.equal(asId('ITRENTAS_BD'), 'ITRENTAS_BD');
        assert.equal(asId(42), '42');
    });

    it('rechaza objetos (inyección de operadores NoSQL) y formatos inválidos', () => {
        assert.equal(asId({ $ne: null }), null);
        assert.equal(asId(['1']), null);
        assert.equal(asId('a b'), null);
        assert.equal(asId('x'.repeat(129)), null);
    });
});

describe('asIdList', () => {
    it('quita duplicados', () => {
        assert.deepEqual(asIdList(['1', 1, '2'], 10), ['1', '2']);
    });

    it('rechaza vacío, exceso o elementos inválidos', () => {
        assert.equal(asIdList([], 10), null);
        assert.equal(asIdList(['1', '2', '3'], 2), null);
        assert.equal(asIdList(['1', { $gt: '' }], 10), null);
        assert.equal(asIdList('1', 10), null);
    });
});

describe('parseNotificationBody', () => {
    const base = { title: ' Hola ', message: 'Nuevo pedido' };

    it('aplica defaults y recorta texto', () => {
        const { value, error } = parseNotificationBody(base, { defaultType: 'manual' });
        assert.equal(error, undefined);
        assert.deepEqual(value, {
            title: 'Hola', message: 'Nuevo pedido', type: 'manual', module: 'general', metadata: {}, senderId: null,
        });
    });

    it('exige title y message', () => {
        assert.match(parseNotificationBody({ message: 'x' }, { defaultType: 'manual' }).error, /title/);
        assert.match(parseNotificationBody({ title: 'x' }, { defaultType: 'manual' }).error, /message/);
        assert.match(parseNotificationBody(null, { defaultType: 'manual' }).error, /title/);
    });

    it('valida type y module contra catálogo', () => {
        assert.match(parseNotificationBody({ ...base, type: 'spam' }, { defaultType: 'manual' }).error, /type/);
        assert.match(parseNotificationBody({ ...base, module: 'rh' }, { defaultType: 'manual' }).error, /module/);
    });

    it('metadata.route solo admite rutas internas', () => {
        const ok = parseNotificationBody({ ...base, metadata: { route: '/crm/pedidos/1' } }, { defaultType: 'manual' });
        assert.equal(ok.value.metadata.route, '/crm/pedidos/1');

        for (const route of ['https://evil.com', '//evil.com', 'javascript:alert(1)']) {
            const res = parseNotificationBody({ ...base, metadata: { route } }, { defaultType: 'manual' });
            assert.match(res.error, /metadata/, route);
        }
    });

    it('rechaza metadata demasiado grande o que no es objeto', () => {
        const grande = { blob: 'x'.repeat(5000) };
        assert.match(parseNotificationBody({ ...base, metadata: grande }, { defaultType: 'manual' }).error, /metadata/);
        assert.match(parseNotificationBody({ ...base, metadata: [1] }, { defaultType: 'manual' }).error, /metadata/);
    });

    it('valida senderId', () => {
        assert.equal(parseNotificationBody({ ...base, senderId: 7 }, { defaultType: 'manual' }).value.senderId, '7');
        assert.match(parseNotificationBody({ ...base, senderId: { $ne: 1 } }, { defaultType: 'manual' }).error, /senderId/);
    });
});
