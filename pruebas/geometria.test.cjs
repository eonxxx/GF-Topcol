'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { aNumero, leerCoordenadas, medir, aDMS } = require('../js/geometria.js');

const LOTE = [[1000, 1000], [1048.4, 1008.2], [1052.9, 1052.75], [1011.1, 1061.3], [998.6, 1040.4]];

test('aNumero entiende comas decimales y puntos de miles', () => {
  assert.equal(aNumero('1048,4'), 1048.4);
  assert.equal(aNumero('1048.4'), 1048.4);
  assert.equal(aNumero('1.048,4'), 1048.4);
  assert.equal(aNumero('1,048.4'), 1048.4);
  assert.equal(aNumero('4.900.000'), 4900000);
  assert.equal(aNumero('4,900,000'), 4900000);
  assert.equal(aNumero('-12,5'), -12.5);
  assert.ok(Number.isNaN(aNumero('V1')));
  assert.ok(Number.isNaN(aNumero('')));
});

test('leerCoordenadas acepta tabulaciones, punto y coma, espacios y comas', () => {
  const r = leerCoordenadas('1000\t1000\n1048,4;1008,2\n1052.9 1052.75\n1011.1,1061.3');
  assert.deepEqual(r.puntos, [[1000, 1000], [1048.4, 1008.2], [1052.9, 1052.75], [1011.1, 1061.3]]);
  assert.deepEqual(r.malas, []);
});

test('leerCoordenadas salta el número de punto, los encabezados y el cierre repetido', () => {
  const r = leerCoordenadas('Este\tNorte\n1\t0\t0\t95,2\nV2 100 0\n3;100;100\n4 0 100\n5 0 0');
  assert.deepEqual(r.puntos, [[0, 0], [100, 0], [100, 100], [0, 100]]);
  assert.deepEqual(r.malas, []);
});

test('leerCoordenadas avisa las líneas que no entiende', () => {
  const r = leerCoordenadas('0 0\n12\n100 0\n100 100');
  assert.deepEqual(r.malas, [2]);
  assert.equal(r.puntos.length, 3);
});

test('medir da el área y el perímetro del lote de ejemplo', () => {
  const r = medir(LOTE);
  assert.equal(r.area.toFixed(2), '2655.41');
  assert.equal(r.perimetro.toFixed(2), '201.31');
  assert.equal(r.lados.length, 5);
  assert.equal(r.cruza, false);
});

test('medir no depende del sentido de los vértices', () => {
  assert.equal(medir([...LOTE].reverse()).area.toFixed(6), medir(LOTE).area.toFixed(6));
});

test('medir: cuadrado de 100 m, azimuts y lados', () => {
  const r = medir([[0, 0], [100, 0], [100, 100], [0, 100]]);
  assert.equal(r.area, 10000);
  assert.equal(r.perimetro, 400);
  assert.deepEqual(r.lados.map((l) => Math.round(l.azimut)), [90, 0, 270, 180]);
});

test('medir detecta lados que se cruzan', () => {
  assert.equal(medir([[0, 0], [100, 100], [100, 0], [0, 100]]).cruza, true);
});

test('medir devuelve null con menos de 3 vértices', () => {
  assert.equal(medir([[0, 0], [1, 1]]), null);
  assert.equal(medir([]), null);
});

test('aDMS redondea a la décima de segundo y lleva los minutos', () => {
  assert.equal(aDMS(0), '0° 00′ 00,0″');
  assert.equal(aDMS(45.5), '45° 30′ 00,0″');
  assert.equal(aDMS(10.9999999), '11° 00′ 00,0″');
  assert.equal(aDMS(359.99999), '0° 00′ 00,0″');
  assert.equal(aDMS(-90), '270° 00′ 00,0″');
  assert.equal(aDMS(80.38416667), '80° 23′ 03,0″');
});
