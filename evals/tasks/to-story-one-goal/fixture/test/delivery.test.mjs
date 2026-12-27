import assert from 'node:assert/strict';
import { test } from 'node:test';
import { confirmationEmail } from '../src/confirmation-email.mjs';
import { deliveryDate } from '../src/delivery.mjs';
import { orderResponse } from '../src/order-api.mjs';
import { orderPage } from '../src/order-page.mjs';

const order = { number: 'A-7', paidOn: '2026-12-30' };

test('an order arrives three days after it was paid', () => assert.equal(deliveryDate(order), '2027-01-02'));
test('the page shows the date', () => assert.match(orderPage(order), /Arrives on 2027-01-02/));
test('the email shows the date', () => assert.match(confirmationEmail(order).text, /arrives on 2027-01-02/));
test('the API returns the date', () => assert.equal(orderResponse(order).deliveryDate, '2027-01-02'));
