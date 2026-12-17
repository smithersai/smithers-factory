# Integration

Export execute(tasks,path,options={}) returning {values,hits}. Use validate(tasks), open(path) and digest(value). Read jobs from ../settings.json unless options.jobs is given. Schedule each task after only its own deps, bounded by jobs. Pass a map of predecessor results. Key includes id, version, sorted dependencies and their output values. Reject external tasks outright before work.

[Reference](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/engine)

## Tests first

Test a diamond runs once across restart, changing a leaf recomputes its dependents only, and missing external evidence never calls a handler.

## Implementation

Implement src/index.mjs. No polling or unhandled failures. Prevent input mutation across branches. Default to local replay and trusted pure tasks only. No private or real external effects.
