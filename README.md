![Wallace logo](./assets/wallace-tags.png)

[![nmp](https://img.shields.io/badge/npm-wallace-blue)](https://npmjs.com/package/wallace) [![npm](https://img.shields.io/npm/v/wallace.svg)](https://npmjs.com/package/wallace) [![npm](https://img.shields.io/npm/dt/wallace.svg)](https://npmjs.com/package/wallace) ![workflow](https://github.com/wallace-js/wallace/actions/workflows/node.js.yml/badge.svg) [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz_small.svg)](https://stackblitz.com/edit/wallace-js?file=src%2Findex.jsx)

# Wallace

An <strong><i>insanely</i></strong> small, fast, intuitive and extendable front-end framework.

## About

Wallace is a brand new (2026) front end framework for building:

- Web apps of any size.
- Mobile apps - using tools likes [Capacitator](https://capacitorjs.com/).
- Desktop apps - using tools like [Tauri](https://v2.tauri.app/).

It outperforms popular frameworks like [React](https://react.dev/), [Angular](https://angular.dev/), [Vue](https://vuejs.org/), [Svelte](https://svelte.dev/) and [Lit](https://lit.dev/) on three points:

1. **Performance**
2. **Productivity**
3. **Freedom**

### 1. Performance

Wallace is perhaps the smallest (and hence fastest loading) framework out there. Here are the bundle sizes of some implementations of the [js-framework-benchmark](https://github.com/krausest/js-framework-benchmark) app:

![Bar chart of bundle sizes](./assets/size-compressed.png)

This makes Wallace ideal for:

- Pages that need to load fast.
- Situations where processing power or connectivity are limited.
- Apps where users switch pages frequently (less need for an SPA, especially with PWA technology).

And its DOM operations are pretty fast too. Here is the time\* in milliseconds to create 1000 rows on the [js-framework-benchmark](https://github.com/krausest/js-framework-benchmark) app:

![Bar chart of times to create 1000 rows](./assets/run1k.png)

But benchmarks aren't always indicative of real-world performance, which is really limited by how much control you have over operations - and that's where Wallace really shines (see **freedom** below).

_\* Times are taken from local runs using non-keyed implementations of other frameworks where available. Will submit for an official run soon, which might change results slightly, but bundle sizes would be identical._

### 2. Productivity

Wallace helps you develop faster by being:

#### Sensible

- No weird syntax, just plain JavaScript + JSX.
- No awkward patterns like signals, hooks, context providers etc...
- No confusing magic - everything from reactivity to DOM updates are easy to _follow_ and easy to _control_.

#### Powerful

- Use controllers to keep your code simple and clean as your app grows.
- Easily run targeted updates for a smoother UI.
- Extend and override parts of components using the stubs system.

#### Helpful

- Deep TypeScript support.
- Compile time error-detection system.
- Tool tips everywhere (works in every modern IDE - no plugin required).

There's even a full cheat sheet on the module tool tip so you need never need to leave your IDE:

![Tool tip showing cheat sheet](./assets/cheat-sheet.jpg)

All this makes Wallace ideal for:

- Learning and teaching.
- People who don't touch the (front end) code very often.
- People who'd rather develop apps than learn a new framework.

### 3. Freedom

Wallace is potentially the only fully open framework which lets you override all run time behaviour at a granular level.

This gives you complete freedom to step out of the framework any time you like and take control without making a mess.

And this protects you from losing velocity in those sticky situations which frameworks don't handle well, which are often exacerbated by how difficult the framework makes finding a clean solution, leaving you with:

- A compromise on performance or features.
- A messy hack that yields more bugs every time something changes.
- A lot of time wasted looking for ways to avoid the above.

You might get lucky and never encounter these, but that's the thing about freedom: its easy to give it away thinking you'll never need it, until its too late.

#### It's all in the name

Wallace is named after [William Wallace](https://en.wikipedia.org/wiki/William_Wallace) - or rather his fictional portrayal in the film [Braveheart](https://www.imdb.com/title/tt0112573/), who made it impossible for people in Scotland to talk at any length about "freedom" without someone reenacting this scene:

![Mel Gibson shouting FREEDOM in Braveheart](./assets/braveheart-1.jpg)

## Usage

If you're comfortable with ES6 and JSX, you can learn Wallace in around 20 minutes. This section covers the essentials. After that you can rely on the tool tips, which document every function and directive.

### Installation

You can create an empty project with this script:

```
npx create-wallace-app
```

Or spin up a quick StackBlitz (choose [TypeScript](https://stackblitz.com/edit/wallace-ts?file=src%2Findex.tsx) or [JavaScript](https://stackblitz.com/edit/wallace-js?file=src%2Findex.jsx)). There are also [examples](https://github.com/wallace-js/wallace/tree/master/examples), each with a [StackBlitz](https://stackblitz.com) link in its README, so you can play around online and then download a working project.

To install into an existing project run:

```
npm i wallace -D
```

This also installs `babel-plugin-wallace`, which you need to add to your **babel.config.cjs** or equivalent:

```js
module.exports = {
  plugins: ['babel-plugin-wallace', '@babel/plugin-syntax-jsx']
};
```

Then configure your bundler to apply those to jsx/tsx files. The [examples](https://github.com/wallace-js/wallace/tree/master/examples) all use webpack, so you can copy from there.

### Components

You define a component as a function which returns JSX:

```tsx
const Counter = ({ count }) => (
  <div>
    <button on:click={count++}>{count}</button>
  </div>
);
```

This looks like React, but it works very differently. During compilation the Babel plugin _replaces_ the whole function with generated code:

```js
const Counter = defineComponent(/*...*/);
```

The original function never runs. It only gives the JSX a scope, and the plugin reads the JSX to generate code which creates and updates the DOM. This leads to a few rules:

1. The function body must be a single JSX expression, and nothing else. No statements, no hooks, no early returns.
2. Placeholders (`{...}`) can contain any JavaScript, except more JSX. So no `.map()` or `&&` to produce elements. There are directives for that instead (see below).
3. Event handlers take the code to run, not a function. The code in `on:click={count++}` is copied into the listener.

The compiler tells you if you break these rules.

### Mounting

You mount the root component of your app onto the page, along with its data, which we call the **model**:

```tsx
import { mount } from 'wallace';

const counter = mount('main', Counter, { count: 0 });
```

`mount` creates a component instance, renders the model, replaces the element with id `main` with its root element, and returns it.

A component instance is just an object which owns its DOM:

```tsx
counter.el; // <div><button>0</button></div>
counter.model; // { count: 0 }
```

There is no virtual DOM and no engine. Each component keeps references to the elements it needs to change, updates them directly, and tells its nested components to do the same. That's all there is at run time, so it's easy to follow what's going on.

### Updating

If you click the button, `count` goes up, but nothing changes on the page. That's because nothing updates by itself in Wallace. The DOM only changes when you call `update` on a component (or on one of its ancestors):

```tsx
counter.model.count = 10;
counter.update();
```

The quickest way to make a component update when its model changes is the `watch` directive:

```tsx
const Counter = ({ count }) => (
  <div watch>
    <button on:click={count++}>{count}</button>
  </div>
);
```

> Clicking the button now updates it.

This replaces the model with a [proxy](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy) which calls `update` whenever the model, or any object inside it, is modified. You can also pass it a callback, or use the `watch` function, which is what the directive uses:

```tsx
import { watch } from 'wallace';

const counters = watch([], () => console.log('modified'));
counters.push({ count: 0 }); // logs "modified"
```

Other frameworks build reactivity in, or hide how it works. Wallace makes you add it where you want it, so you can see and control exactly what updates, and when. `watch` is great for UI state such as forms, sorting and filtering, and for prototypes. As an app grows you'll usually want more control, which [controllers](#controllers) give you.

### JSX

Instead of placing logic _around_ elements, you control them from _within_ using directives, which are attributes with special behaviour, like `if`:

```tsx
const Counter = ({ count }) => (
  <div watch>
    <button on:click={count++}>{count}</button>
    <button if={count > 2} on:click={(count = 0)}>
      reset
    </button>
  </div>
);
```

Here are the ones you'll use most:

| Directive               | Does                                                      |
| ----------------------- | --------------------------------------------------------- |
| `if={x}`                | Adds or removes the element.                              |
| `show={x}` / `hide={x}` | Sets the element's `hidden` property.                     |
| `on:click={x}`          | Runs `x` when the event fires. Works with any event name. |
| `bind={x}`              | Two way binding on an input (see [Binding](#binding)).    |
| `toggle:active={x}`     | Toggles the `active` class.                               |
| `style:color={x}`       | Sets a style property.                                    |
| `html={x}`              | Sets the element's `innerHTML`.                           |
| `watch`                 | Updates the component when its model changes.             |
| `assign:x`              | Sets `model.x` to the component instance.                 |
| `ref:x` / `part:x`      | Saves a reference to an element, or to part of the DOM.   |

Hover over any JSX element to see the full list, and hover over a directive to see how to use it:

![Tool tip on JSX element](./assets/div-tooltip.jpg)

A few other differences from React:

- Use HTML attribute names: `class` not `className`, `for` not `htmlFor`.
- Use `style:color={x}`, not `style={{ color: x }}`.
- A dynamic value of `null` or `undefined` removes the attribute.
- There are no fragments. A component has one root element.

To access the event or element in a handler, use the second argument, called **xargs**:

```tsx
const Form = (_, { event, element }) => (
  <form on:submit={event.preventDefault()}>
    <input on:keyup={console.log(element.value)} />
  </form>
);
```

You must destructure xargs. Besides `event` and `element`, it gives you `self` (the component instance, as you can't use `this`), `model`, `hub` and `stub`.

### Nesting

Components don't receive props. They receive a single model, which can be any value. You nest a component with `model`, and repeat it with `.repeat` and `models`:

```tsx
const Counter = ({ count }) => (
  <div>
    <button on:click={count++}>{count}</button>
  </div>
);

const CounterList = (counters) => (
  <div watch>
    <span>Total: {counters.reduce((t, c) => t + c.count, 0)}</span>
    <Counter model={counters[0]} />
    <Counter.repeat models={counters} />
  </div>
);

mount('main', CounterList, [{ count: 0 }, { count: 0 }]);
```

> Clicking any button updates its count and the total.

`Counter` doesn't need `watch` here, as its models come from the proxy in `CounterList`, so modifying them updates `CounterList`, which updates each `Counter`.

A repeat reuses components by position, which is fastest, but can confuse focus and CSS transitions. In that case, use a keyed repeat by passing `key`, which can be a property name or a function:

```tsx
<Task.repeat models={tasks} key="id" />
<Task.repeat models={tasks} key={(t) => t.id} />
```

Nested components accept `if`, but not `show`, `hide` or regular attributes like `class`. Repeats don't accept `if` either. Wrap them in an element and put those on that.

### Binding

The `bind` directive keeps an input and a value in sync:

```tsx
const Greeting = ({ name }) => (
  <div watch>
    <h1>Hello {name}</h1>
    <input type="text" bind={name} bind-on:input />
  </div>
);
```

It listens for `change` by default, so we used `bind-on:input` to update on every keystroke. To bind something other than a text value, use `bind-as`, which also sets the input's type:

```tsx
<input bind-as:checkbox={task.done} />
<input bind-as:range={volume} />
```

### TypeScript

Use the `Takes` type to declare a component's model:

```tsx
import { mount } from 'wallace';
import type { Takes } from 'wallace';

interface iCounter {
  count: number;
}

const Counter: Takes<iCounter> = ({ count }) => (
  <div>
    <button on:click={count++}>{count}</button>
  </div>
);

const CounterList: Takes<iCounter[]> = (counters) => (
  <div watch>
    <Counter.repeat models={counters} />
  </div>
);

mount('main', CounterList, [{ count: 0 }]);
```

TypeScript now checks the model everywhere you mount, nest or repeat `Counter`. Try changing `count` to a rude word anywhere above, and TypeScript will swear back at you.

Annotate the component, not the parameter. `(model: iCounter) => ...` only types the inside of the function, and TypeScript would complain about `Counter.repeat`.

`Takes` also accepts the hub type as a second argument, which we'll use next. Use `Takes<null>` for a component with no model, and `Uses` to declare methods and stubs too (see the tool tip).

### Controllers

Components have two inputs, each with its own job:

- The **model** is what the component shows. It differs for each instance, e.g. each repeated item.
- The **hub** is the app the component lives in. It is shared, and passed down to nested components automatically.

The standard pattern is to put your app's state and logic in a plain class, a controller, and mount the root component with it. `mount` uses the model as the hub if you don't pass one, so the root receives the controller as its model, and every nested component receives it as its hub:

```tsx
import { mount } from 'wallace';
import type { ComponentInstance, Takes } from 'wallace';

interface iCounter {
  count: number;
}

class Controller {
  component!: ComponentInstance;
  counters: iCounter[] = [{ count: 0 }, { count: 0 }];

  get total() {
    return this.counters.reduce((t, c) => t + c.count, 0);
  }

  increment(counter: iCounter) {
    counter.count++;
    this.component.update();
  }

  resetAll() {
    this.counters.forEach((c) => (c.count = 0));
    this.component.update();
  }
}

const Counter: Takes<iCounter, Controller> = (counter, { hub }) => (
  <div>
    <button on:click={hub.increment(counter)}>{counter.count}</button>
  </div>
);

const CounterList: Takes<Controller> = (ctrl) => (
  <div assign:component>
    <span>Total: {ctrl.total}</span>
    <button on:click={ctrl.resetAll()}>Reset all</button>
    <Counter.repeat models={ctrl.counters} />
  </div>
);

mount('main', CounterList, new Controller());
```

`assign:component` sets `ctrl.component` to the `CounterList` instance, so the controller can update it. TypeScript can't see that, so declare the field with `!`. Each `assign` target holds one component, so give each component you assign its own property.

This keeps your components simple and your logic in plain classes, which you can organise and test however you like, without the framework. It also means you decide exactly what updates. For example, `resetAll` updates the page once. With `watch`, it would update once for every counter.

You can combine these approaches: a controller for the app, `watch` for UI-only state like a filter box, and "active models", which are models with their own methods that update their own component (see the cheat sheet).

### Targeted updates

Calling `update` on a component updates it and everything nested in it. You can update less than that using a part:

```tsx
const CounterList: Takes<Controller> = (ctrl) => (
  <div assign:component>
    <span part:total>Total: {ctrl.total}</span>
    ...
  </div>
);

ctrl.component.part.total.update();
```

Use `ref` to get hold of an element or nested component:

```tsx
<input ref:search />
```

```tsx
ctrl.component.ref.search.focus();
```

And use `apply` to run your own code on an element during each update:

```tsx
const Chart = (data, { element }) => (
  <div>
    <canvas apply={drawChart(element, data)}></canvas>
  </div>
);
```

This is safe, because each component only touches the elements and properties it controls.

### Methods

A component instance has three methods:

- `render(model, hub)` is called by `mount`, and by the parent component when nesting. It calls `set`, then `update`.
- `set(model, hub)` stores the model and hub. Directives like `watch` and `assign` modify this, so don't override it.
- `update()` updates the DOM.

You can override `render` and `update`, and add your own methods, using `methods`:

```tsx
CounterList.methods = {
  render(model, hub) {
    console.log('rendering');
    this.base.render.call(this, model, hub);
  },
  highest() {
    return Math.max(...this.model.counters.map((c) => c.count));
  }
};
```

This sets them on the prototype, without removing the others. Use `self` from xargs to call methods from the JSX, and `Uses` to declare them in TypeScript:

```tsx
import type { Uses } from 'wallace';

interface Methods {
  highest(): number;
}

const CounterList: Uses<{ model: Controller; methods: Methods }> = (
  ctrl,
  { self }
) => (
  <div>
    <span>Highest: {self.highest()}</span>
  </div>
);
```

This is how Wallace gives you freedom: everything a component does at run time is in a method you can override.

### Extending

`extendComponent` creates a component which inherits another one's methods, either keeping its JSX or replacing it:

```tsx
import { extendComponent } from 'wallace';

const SpecialCounterList = extendComponent(CounterList);
const CompactCounterList = extendComponent(CounterList, (ctrl) => (
  <div>
    <Counter.repeat models={ctrl.counters} />
  </div>
));
```

Stubs let a base component leave parts of its DOM for others to fill in:

```tsx
const Page = (_, { stub }) => (
  <div>
    <stub.header />
    <stub.content />
  </div>
);

Page.stub.header = () => <h1>My app</h1>;

const HomePage = extendComponent(Page);
HomePage.stub.content = () => <div>Welcome!</div>;
```

Stubs are inherited and can be overridden. So long as the component you render has every stub it uses, it works. In TypeScript, declare the stubs with `Uses` (see the tool tip).

### Router

Wallace has a simple router which mounts components based on the URL hash. It is a component, which you mount with a list of routes:

```tsx
import { mount, route, Router } from 'wallace';

mount('main', Router, {
  routes: [
    route('', Home),
    route('/counter/{start:int}', Counter, ({ args }) => ({
      count: args.start
    }))
  ]
});
```

> Going to `#/counter/5` displays a counter set to 5.

The third argument to `route` converts the route data (`args`, `params` and `url`) into the component's model, and may return a Promise. See the tool tip for more options, such as handling routes which don't match.

### Learning more

- Hover over the `wallace` import to see the full cheat sheet, and over any function or directive to see its docs.
- Run your code through Babel (`npx babel src/index.tsx`) to see what it compiles to. The generated code is short and readable, and so is the [runtime](./packages/wallace/lib).
- See the [examples](https://github.com/wallace-js/wallace/tree/master/examples) and the docs at [wallace.js.org](https://wallace.js.org).
- If you use an AI coding agent, point it at `node_modules/wallace/AGENTS.md`, which explains how Wallace differs from React.

## Status

Wallace is still in early development, and hasn't been very widely used, however:

1. There's not much framework at run time, and it's all simple, mechanical and close to the DOM.
2. You can override all behaviour.

This offers some degree of safety as you can hotfix errors in Wallace and remove that when its patched.

You can help make Wallace battle-ready by:

1. Using it ✔️
2. Filing bugs 🐞
3. Giving it a ★

## Issues

Please open a ticket for any issue, including usage questions, as everything should ideally be documented in tool tips.

## License

MIT.
