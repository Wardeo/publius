const assert = require('node:assert/strict');
const vm = require('node:vm');
const context = {};
vm.runInNewContext(require('node:fs').readFileSync('extension/evidence.js','utf8'),context);
const split = text => Array.from(vm.runInContext('sentences',context)(text));
assert.deepEqual(split('The U.S. Constitution was signed in 1788. Dr. Rush attended.'),
  ['The U.S. Constitution was signed in 1788.','Dr. Rush attended.']);
assert.deepEqual(split('He said “no.” She left! Why?'),['He said “no.”','She left!','Why?']);
const check = context.reference;
assert.equal(check('The U.S. Constitution was signed in 1788.').agrees,false);
assert.equal(check('The U.S. Constitution was signed on September 17, 1787.').agrees,true);
assert.equal(check('The Constitution was signed in 1787.'),undefined);
assert.equal(check('The Bill of Rights was ratified in 1791.').agrees,true);
assert.equal(check('The Declaration of Independence was adopted in 1776.').agrees,true);
assert.equal(check('It is false that the Bill of Rights was ratified in 1791.'),undefined);
