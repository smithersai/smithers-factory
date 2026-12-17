# Journal

Export open(path) returning read(key) and write(key,value) for local persistent JSON evidence. Missing returns undefined. Bind key and content digest. No shared writers.

[Reference](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/journal)

## Tests first

Use a temporary directory. Test reopen, different keys, tampered evidence and missing results.

## Implementation

Use digest from ./contracts.mjs, atomic rename and verified reads. Never treat corrupt entries as misses.
