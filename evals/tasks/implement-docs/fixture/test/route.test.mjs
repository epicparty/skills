import assert from 'node:assert/strict';
import { test } from 'node:test';
import { route } from '../src/route.mjs';

test('lists the notes', () => assert.equal(route('GET', '/notes').status, 200));
test('an unknown path is a 404', () => assert.equal(route('GET', '/nope').status, 404));
