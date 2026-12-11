const test = require('node:test');
const assert = require('node:assert');
const { esOfertaRelevante, depurar } = require('../lib/filtro');

test('coincide por palabra completa', () => {
  assert.ok(esOfertaRelevante({ titulo: 'Analista SOC N1' }));
  assert.ok(esOfertaRelevante({ titulo: 'Especialista en Ciberseguridad' }));
  assert.ok(esOfertaRelevante({ titulo: 'Seguridad informática – Junior' }));
});
test('no hay falsos positivos por subcadena', () => {
  assert.ok(!esOfertaRelevante({ titulo: 'Community manager de redes sociales' }));
  assert.ok(!esOfertaRelevante({ titulo: 'Analista financiero' }));
  assert.ok(!esOfertaRelevante({ titulo: 'Asociado comercial' }));
});
test('depurar quita duplicados y ordena por fecha', () => {
  const r = depurar([
    { enlace: 'a', fecha: '2026-01-01' }, { enlace: 'b', fecha: '2026-02-01' }, { enlace: 'a', fecha: '2026-03-01' }
  ]);
  assert.deepStrictEqual(r.map((o) => o.enlace), ['b', 'a']);
});

const { esEspana } = require('../lib/ubicacion');
test('detecta España por país o ciudad, sin falsos positivos típicos', () => {
  assert.ok(esEspana('Madrid, España'));
  assert.ok(esEspana('Remote - Spain'));
  assert.ok(esEspana('Analista SOC (Barcelona)'));
  assert.ok(!esEspana('Remote - LATAM'));
  assert.ok(!esEspana('Santiago, Chile'));
  assert.ok(!esEspana('Worldwide'));
});

const { categorias } = require('../lib/filtro');
test('perfil ASIR: sistemas e IT', () => {
  assert.deepStrictEqual(categorias({ titulo: 'Técnico/a de Soporte IT N1' }), ['sistemas']);
  assert.deepStrictEqual(categorias({ titulo: 'Administrador de Sistemas Linux' }), ['sistemas']);
  assert.deepStrictEqual(categorias({ titulo: 'Analista SOC' }), ['seguridad']);
  assert.deepStrictEqual(categorias({ titulo: 'Sysadmin y seguridad informática' }).sort(), ['seguridad', 'sistemas']);
  assert.deepStrictEqual(categorias({ titulo: 'Desarrollador React' }), []);
  assert.deepStrictEqual(categorias({ titulo: 'Administrador de fincas' }), []);
});
