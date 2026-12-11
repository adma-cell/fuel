import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeVariants, validCheckDigit, mapOffProduct, lookupBarcode } from '../../js/barcode.js';
import { portion } from '../../js/units.js';

test('check digits: real codes pass, typos fail', () => {
  assert.equal(validCheckDigit('049000028911'), true); // Coca-Cola UPC-A
  assert.equal(validCheckDigit('0049000028911'), true); // same as EAN-13
  assert.equal(validCheckDigit('5449000000996'), true); // Coca-Cola EAN-13
  assert.equal(validCheckDigit('96385074'), true); // EAN-8
  assert.equal(validCheckDigit('049000028912'), false);
  assert.equal(validCheckDigit('12345'), false);
});

test('UPC-A also tries the EAN-13 form', () => {
  assert.deepEqual(codeVariants('049000028911'), ['049000028911', '0049000028911']);
  assert.deepEqual(codeVariants('0049000028911'), ['0049000028911', '049000028911']);
  assert.deepEqual(codeVariants('12 34'), []);
});

const product = {
  product_name: 'Chicken Breast Strips',
  brands: 'Tyson, Tyson Foods',
  serving_size: '84 g',
  serving_quantity: 84,
  nutriments: { 'energy-kcal_100g': 131, proteins_100g: 23.8, carbohydrates_100g: 1.2, fat_100g: 3.6 },
};

test('maps an Open Food Facts product to a weighed food', () => {
  const f = mapOffProduct('023700036020', product);
  assert.equal(f.id, 'b:023700036020');
  assert.equal(f.name, 'Tyson Chicken Breast Strips');
  assert.equal(f.g, true);
  assert.deepEqual(f.n, [131, 23.8, 1.2, 3.6]);
  assert.equal(f.du, 'serving (84 g)');
  assert.equal(portion(f, 1, f.du).kcal, 110);
  assert.equal(portion(f, 100, 'g').kcal, 131);
});

test('falls back to kJ, then to per-serving values', () => {
  const kj = mapOffProduct('1', { product_name: 'X', nutriments: { energy_100g: 418.4 } });
  assert.equal(kj.n[0], 100);
  const perServ = mapOffProduct('2', {
    product_name: 'Bar', serving_quantity: 50,
    nutriments: { 'energy-kcal_serving': 200, proteins_serving: 20, carbohydrates_serving: 22, fat_serving: 7 },
  });
  assert.deepEqual(perServ.n, [400, 40, 44, 14]);
  assert.equal(mapOffProduct('3', { product_name: 'No data', nutriments: {} }), null);
  assert.equal(mapOffProduct('4', null), null);
});

test('does not double the brand name', () => {
  const f = mapOffProduct('5', { product_name: 'Celsius Sparkling Orange', brands: 'Celsius', nutriments: { 'energy-kcal_100g': 3 } });
  assert.equal(f.name, 'Celsius Sparkling Orange');
});

test('lookup tries both code forms and handles not found / errors', async () => {
  const calls = [];
  const fake = async (url) => {
    calls.push(url);
    if (url.includes('/0049000028911.json')) return { ok: true, json: async () => ({ status: 1, product: { ...product, product_name: 'Coke' } }) };
    return { ok: true, json: async () => ({ status: 0 }) };
  };
  const f = await lookupBarcode('049000028911', fake);
  assert.equal(calls.length, 2);
  assert.equal(f.id, 'b:049000028911');
  assert.match(f.name, /Coke/);

  const none = await lookupBarcode('5449000000996', async () => ({ ok: true, json: async () => ({ status: 0 }) }));
  assert.equal(none, null);

  await assert.rejects(lookupBarcode('5449000000996', async () => ({ ok: false, status: 500 })));
  await assert.rejects(lookupBarcode('5449000000996', async () => { throw new TypeError('offline'); }));
});

// ---- flashlight ----
import { torchFor } from '../../js/barcode.js';
const fakeVideo = (caps, fail = false) => {
  const calls = [];
  const track = {
    getCapabilities: () => caps,
    applyConstraints: async (c) => { if (fail) throw new Error('nope'); calls.push(c); },
  };
  return { video: { srcObject: { getVideoTracks: () => [track] } }, calls };
};
test('torchFor toggles the torch constraint', async () => {
  const { video, calls } = fakeVideo({ torch: true });
  const t = torchFor(video);
  assert.ok(t);
  assert.equal(await t.toggle(), true);
  assert.equal(t.on, true);
  assert.equal(await t.toggle(), false);
  assert.deepEqual(calls, [{ advanced: [{ torch: true }] }, { advanced: [{ torch: false }] }]);
});
test('torchFor is null with no camera or explicit no-torch', () => {
  assert.equal(torchFor({ srcObject: null }), null);
  assert.equal(torchFor(fakeVideo({ torch: false }).video), null);
});
test('torchFor keeps state off when the phone refuses', async () => {
  const t = torchFor(fakeVideo({}, true).video);
  await assert.rejects(t.set(true));
  assert.equal(t.on, false);
});
