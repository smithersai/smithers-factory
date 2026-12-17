# Contracts

A task has id, version, deps of IDs, run(inputs) returning a JSON value and an optional external flag. Expose digest(value) for JSON with canonical object keys, ordered arrays, no undefined, non-finite or cyclic values.

[Reference](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/plan)

## Tests first

Exercise key order, nested arrays, invalid input and distinct hashes. Import ../src/contracts.mjs.

## Implementation

Export digest from src/contracts.mjs. Use node:crypto SHA-256 and strict JSON.
