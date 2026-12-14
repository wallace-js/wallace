# Router

`Router` and `route` are in `packages/wallace/lib/router.js`. Their types and user docs
are in `lib/types.d.ts` (see also [TypeScript](TypeScript.md#the-router)).

## How it works

`Router` is an ordinary component (`<div></div>`) whose prototype overrides `render`
and `dismount`, and adds `onHashChange` and `mount`.

- On its first `render`, and the first after a `dismount`, it adds a `hashchange`
  listener (kept in `_h`) and routes to the current hash. Later renders, e.g. when a
  parent updates, do neither, so they don't add listeners or re-render the page.
- It used to listen for `load` instead of routing on render. That missed the event when
  the router was mounted after the page loaded.
- `onHashChange` tries each route in order. The first match's converter may be async, so
  `_alive` is checked after awaiting it, in case the router was dismounted meanwhile.
- If nothing matches, or a converter throws, it calls `model.error`. The default
  rethrows, which ends up as an unhandled rejection, as `onHashChange` is async.
- `dismount` removes the listener and calls the current route's cleanup.

Each `Route` creates its component once and reuses it, so two routers given the same
`Route` objects share the component, and whichever routed last has its element.

## Flags

- `allowBase` is required, as `render` calls `this.base.render`.
- `allowDismount` is not required. Without it a router can't be dismounted, so it keeps
  listening, and routing, after it is removed from the page. Most apps mount one router
  for the life of the page, so we don't make them pay for dismount code in every
  component. The user docs say this.

## Tests

`tests/functionality/16.router.spec.jsx`:

- Every test starts with an empty hash (`beforeEach`), and every router has a `""` route
  or an `error` handler, because the router routes as soon as it renders.
- Without `allowDismount`, routers from earlier tests keep listening and route again on
  each hash change. So most tests only run with the flag on, and a few, whose routers
  don't share routes and have an `error` handler which doesn't throw, run with it off.
