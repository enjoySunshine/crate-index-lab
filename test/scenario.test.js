
/*eslint @stylistic/key-spacing: 0, @stylistic/comma-spacing: 0 */

import RBush from '../index.js';
import test from 'node:test';
import assert from 'node:assert/strict';

function bbox(minX, minY, maxX, maxY, name) {
    return {minX, minY, maxX, maxY, name};
}

function names(items) {
    return items.map(item => item.name).join('');
}

const jia  = bbox(0, 0, 4, 3, '甲');
const yi   = bbox(4, 0, 8, 3, '乙');
const bing = bbox(0, 3, 4, 6, '丙');
const ding = bbox(10, 10, 12, 12, '丁');
const wu   = bbox(2, 1, 3, 2, '戊');
const ji   = bbox(8, 3, 9, 4, '己');

const allSix = [jia, yi, bing, ding, wu, ji];

function area(r) {
    return (r.maxX - r.minX) * (r.maxY - r.minY);
}

function loadSix() {
    return new RBush().load(allSix.slice());
}

test('six crates: areas, outer box, and the window', () => {
    const tree = loadSix();
    const root = tree.toJSON();

    assert.equal(area(jia), 12);
    assert.equal(area(yi), 12);
    assert.equal(area(bing), 12);
    assert.equal(area(ding), 4);
    assert.equal(area(wu), 1);
    assert.equal(area(ji), 1);
    assert.equal(allSix.reduce((sum, item) => sum + area(item), 0), 42);

    assert.deepEqual([root.minX, root.minY, root.maxX, root.maxY], [0, 0, 12, 12]);
    assert.equal(area(root), 144);
    assert.equal(144 - 42, 102);

    const result = tree.search(bbox(0, 0, 4, 3));
    assert.equal(names(result), '甲乙丙戊');
    assert.ok(result.includes(wu), '戊 sits inside 甲 but is still returned as its own crate');
});

test('point 4,3 touches 甲, 乙, 丙 but not 戊, 己, 丁', () => {
    const result = loadSix().search(bbox(4, 3, 4, 3));

    assert.equal(names(result), '甲乙丙');
    assert.equal(area(bbox(4, 3, 4, 3)), 0);
});

test('zero-width vertical line at x=4.1 only returns 乙', () => {
    const result = loadSix().search(bbox(4.1, 0, 4.1, 3));

    assert.equal(names(result), '乙');
    assert.equal(area(bbox(4.1, 0, 4.1, 3)), 0);
});

test('window, point and line return 4, 3 and 1 crates', () => {
    const tree = loadSix();
    const window = tree.search(bbox(0, 0, 4, 3));

    assert.equal(window.length, 4);
    assert.equal(tree.search(bbox(4, 3, 4, 3)).length, 3);
    assert.equal(tree.search(bbox(4.1, 0, 4.1, 3)).length, 1);
    assert.equal(window.length - 3, 1);
    assert.equal(3 - 1, 2);
    assert.equal(area(bbox(0, 0, 4, 3)), 12);
});

test('#remove ignores a look-alike crate that was never inserted', () => {
    const tree = loadSix();
    const copy = bbox(4, 0, 8, 3, '乙copy');

    tree.remove(copy);

    assert.equal(tree.all().length, 6);
    assert.equal(names(tree.all()), '甲乙丙丁戊己');
    assert.equal(names(tree.search(bbox(4, 3, 4, 3))), '甲乙丙');

    const root = tree.toJSON();
    assert.deepEqual([root.minX, root.minY, root.maxX, root.maxY], [0, 0, 12, 12]);
});

test('#remove of the real 乙 leaves the outer box at 12,12 because 丁 remains', () => {
    const tree = loadSix();

    tree.remove(yi);

    assert.equal(tree.all().length, 5);
    assert.equal(names(tree.all()), '甲丙丁戊己');
    assert.equal(names(tree.search(bbox(4, 3, 4, 3))), '甲丙');

    const root = tree.toJSON();
    assert.equal(area(root), 144);
    assert.deepEqual([root.minX, root.minY, root.maxX, root.maxY], [0, 0, 12, 12]);
});

test('#remove of 丁 shrinks the outer box to 0,0..9,6 and keeps 乙', () => {
    const tree = loadSix();

    tree.remove(ding);

    assert.equal(tree.all().length, 5);
    assert.equal(names(tree.all()), '甲乙丙戊己');
    assert.equal(names(tree.search(bbox(4, 3, 4, 3))), '甲乙丙');

    const root = tree.toJSON();
    assert.deepEqual([root.minX, root.minY, root.maxX, root.maxY], [0, 0, 9, 6]);
    assert.equal(area(root), 54);
    assert.equal(42 - 4, 38);
    assert.equal(54 - 38, 16);
    assert.equal(144 - 54, 90);
    assert.equal(90 - 4, 86);
});
