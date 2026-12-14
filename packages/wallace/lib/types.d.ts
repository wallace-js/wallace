/**
 * This file lies about several definitions in order to make TypeScript work with JSX.
 * Note that docstrings will appear in most IDE tooltips, selecting the latest overload.
 */

/**
# Wallace cheat sheet

### Contents

  1. Components
  2. JSX
  3. Nesting
  4. Repeating
  5. Directives
  6. TypeScript
  7. Patterns
  8. Inheritance
  9. Stubs
 10. Helpers
 11. Flags
 12. Development checks

For more detailed documentation go to https://wallace.js.org/docs/


## 1. Components

### 1.1 Defining

You define a component by assigning a JSX function to a value:

```tsx
const MyComponent = () => <div>Hello</div>;
```

The function body must be a single JSX expression, returned, and nothing else. Use
arrow functions with parentheses: `() => (<div></div>)`. Note that `() => { <div></div> }`
is invalid as it does not return anything.

Regular functions and object methods also work, so long as the body only contains the
return statement:

```tsx
function MyComponent() {
  return <div>Hello</div>;
}
```

The function takes two arguments, both optional:

1. **model** - which *may* be destructured.
2. **xargs** - which *must* be destructured to exactly one level, as shown:

```tsx
const MyComponent = ({title}, {hub, event}) => (
  <button on:click={hub.doSomething(event)}>
    {title}
  </button>
);
```

The **xargs** contains:

- `hub` refers to the hub (see Patterns).
- `stub` refers to the stubs, included for typing only.
- `model` refers to the model, in case you want the non-destructured version too.
- `self` refers to the component instance (as `this` is not allowed).
- `event` refers to the event in an event callback.
- `element` refers to the element in an event callback, or in `apply`.

The function will be replaced by a very different one during compilation, therefore:

1. Do not call it from your own code.
2. Do not do weird things with it or within it.

### 1.2 Mounting

You mount the root component of your tree using `mount`:

```tsx
const root = mount("root", MyComponent, model, hub);
```

The arguments are:

1. Element or id string.
2. Component definition.
3. model for the element (optional)
4. hub (optional, defaults to the model)

If you omit the hub, the model is used as the hub. This lets you mount a controller as
the root's model and have it passed down as the hub (see Patterns).

`mount` returns the component instance, allowing you to call its methods:

```tsx
root.update();
```

### 1.3 Methods

Components have three public methods:

#### render(model, hub)

Called from "above" by `mount` or when nesting other components:

```tsx
render(model, hub) {
  this.set(model, hub);
  this.update();
}
```

You can override this method.

#### set(model, hub)

By default it sets the `model` and `hub` fields:

```tsx
set(model, hub) {
  this.model = model;
  this.hub = hub;
}
```

However it may be modified by directives such as `watch` and `assign` and therefore should not be overriden.

#### update()

Updates the DOM. Only called internally by `render`, but you can call it from other
places. You can override this if needed.

#### Overriding

You can override these methods, and add new ones using `methods` property of the
component definition:

```tsx
MyComponent.methods = {
  render(model) {
    this.hub = new MyHub(this, model);
    this.update();
  },
  getName() {
    return 'wallace';
  }
};
```

This has the same effect as setting them on the prototype:

```tsx
MyComponent.prototype.render = function () {};
```

You can use `this.base` to access methods on the base `Component` class:

```tsx
MyComponent.methods = {
  render(model, hub) {
    this.base.render.call(this, model, hub);
  }
};
```

Note that `base` is not the same as `super` in classes which access the lowest override.

You access the instance as `this` in methods, but cannot use `this` in arrow functions,
so use `self` from the **xargs** in component functions.


### 1.4 Fields

Component instances have the following fields:

- `model` the data for this component instance.
- `hub` the hub object.
- `el` the component instance's root element.

Optionally:

- `ref` an object containing named elements or nested components.
- `part` an object containing named parts.

Both `model` and `hub` are set during the `render` method before calling `update`.
There are no restrictions on types but typically:

- `model` is an object with primitive data.
- `hub` is an instance of a custom class.

Nested components will receive:

- The same `hub` as the parent.
- The `model` specified in JSX.

## 2. JSX

Wallace has two JSX rules:

1. JSX is only permitted in components as described above.
2. You cannot put JavaScript expressions before, within or around JSX - except inside
placeholders, and only so long as it does not return further JSX.

Other than that, it's standard JSX, except for three special cases:

1. Directives (attributes with special behaviours).
2. Nesting.
3. Stubs, for inheritance.

Use `class` not `className`, and `style:color={x}` not `style={{color: x}}`.
Fragments (`<></>`) are not supported.

### Events

Use `on:click`, `on:submit` etc. (any event name works, including custom events). The
expression in an event handler is copied into the listener, so write the call you want
to happen, **not** a function:

```tsx
<button on:click={hub.save()}>Save</button>         // correct: calls hub.save()
<button on:click={() => hub.save()}>Save</button>   // wrong: compile error
<button on:click={hub.save}>Save</button>           // wrong: compile error
```

`onClick={...}` still works but is deprecated, and will become a compile error.

Use **xargs** to access the event or element:

```tsx
const Form = (_, { hub, event }) => (
  <form on:submit={hub.submit(event)}></form>
);
```

To just stop a form submitting, use `on:submit={event.preventDefault()}`.

## 3. Nesting

To nest a component use its name and pass `model` if needed:

```tsx
const Task = (task) => (<div></div>);

const TopTasks = (tasks) => (
  <div>
    <Task model={tasks[0]} />
  </div>
);
```

Notes:

 - You cannot nest on the root element.
 - You can use `if` on a nested element, but not `show` or `hide` (wrap it in an
   element and put `show`/`hide` on that instead).
 - Nested elements do not accept regular attributes (like `id` or `class`) or children.
 - You cannot pass a literal object as model (`model={{a: 1}}`) as it would become a
   constant. Pass a variable or expression instead.

## 4. Repeating

To repeat a component use its name followed by `.repeat` and pass `models` which must
be an Array of the model the component uses:

```tsx
const Task = (task) => (<div></div>);

const TaskList = (tasks) => (
  <div>
    <Task.repeat models={tasks} />
  </div>
);
```

This form reuses components sequentially, which may cause issues with CSS animations
and focus, in which case you should use a keyed repeater by passing `key` which can
be a string or a function:

```tsx
const TaskList = (tasks) => (
  <div>
    <Task.repeat models={tasks} key="id"/>
  </div>
);

const TaskList = (tasks) => (
  <div>
    <Task.repeat models={tasks} key={(x) => x.id}/>
  </div>
);
```

Notes:

 - You cannot use repeat on the root element.
 - You cannot use `if`, `show`, `hide` or `ref` on the repeat element (wrap it in an
   element and put `if`/`show`/`hide` on that instead).
 - Never use `.map()` to produce JSX - always use `.repeat`.

## 5. Directives

Directives are attributes with special behaviours. 

You can see the list of available directives by hovering over any JSX element, like
a `div`

You will get more details by hovering on the directive itself, but unfortunately the
tool tip won't display when you use a qualifier, like `class:danger`. To see it you can
temporarily change it to something like `class x:danger`.

You can define your own directives in your babel config.

## 6. TypeScript

There are two types you can use to annotate components:

### Takes

Lets you annotate a component's model and hub (both optional). It must be placed
right after the component name (not inside the parameters):

```tsx
import { Takes } from 'wallace';

interface iTask {
  text: string
}

const Task: Takes<iTask> = ({text}) => <div>{text}</div>;
```

This ensures you pass correct model during mounting, nesting and repeating:

```tsx
const TaskList: Takes<iTask[]> = (tasks) => (
  <div>
    First task:
    <Task model={tasks[0]} />
    <Task.repeat models={tasks.slice(1)} />
  </div>
);

mount("main", TaskList, [{text: 'foo'}]);  // OK
mount("main", TaskList, [{test: 'foo'}]);  // Type error
```

If you require no model, pass `null`:

```tsx
const Task: Takes<null> = () => <div>Hello</div>;
```

The second parameter is the hub type:

```tsx
const Task: Takes<iTask, TaskHub> = ({text}, { hub }) => (
  <div on:click={hub.select(text)}>{text}</div>
);
```

### Uses


Lets you annotate model, hub and other things the component uses. It is used in the same
way as `Takes` except you pass types as an object rather than sequentially, whose fields
are all optional:

```tsx
import type { Uses } from 'wallace';

const Task: Uses<{
  model: Model,
  hub: Hub,
  methods: Methods,
  stub: Stub
}> = () => <div></div>;
```

#### Methods

Custom methods of the component are available `self`:

```tsx
import type { Uses } from 'wallace';

interface TaskMethods {
  getName(): string;
}

const Task: Uses<{methods: TaskMethods}> = (_, { self }) => (
  <div>{self.getName()}</div>
);

Task.methods = {
  getName() { return 'wallace' },
  render(model, hub) {  // types are already known
    this.model = { ...model, notallowed: 1 };  // type error
  }
};
```

The type will pass into the object passed into `methods` so it recognises custom methods
in addition to standard methods like `render`, which are already typed for you.

#### Stubs

You can specify the model and hub of each stub:

```tsx
import type { Takes, Uses } from 'wallace';

interface ParentTypes {
  hub: Hub;
  stub: {
    foo: Takes<iDay>;
    bar: Takes<iDay, Hub>;
  };
}

const Parent: Uses<ParentTypes> = (_, { stub, hub }) => (
  <div>
    <stub.foo model={hub.days[0]} />
    <stub.bar.repeat models={hub.days} />
  </div>
);
```

### Inheritance

The `extendComponent` function transfers the types specified on the base:

```tsx
const Child = extendComponent(Parent);
```

You may specify different types:

```tsx
const Child = extendComponent<newModel, Hub, Methods>(Parent);
```

However:

1. You must specify all those that are specified on base - as omitted types default
   to `any`.
2. Each type must extend its corresponding type on base.

### Other types:

Wallace defines some other types you may use:

 - `Component<Model, Hub, Methods>` - the base component class (it is a 
    constructor, not a class)
 - `ComponentInstance<Model, Hub, Methods>` - a component instance.

## 7. Patterns

Keep components simple, and put your logic in plain classes. Components take two inputs,
and each has its own job:

- **model** is what the component shows. It differs for each instance, e.g. each
  repeated item.
- **hub** is the app the component lives in. It is shared, and passed down to nested
  components automatically. Put state and behaviour which isn't specific to one item
  on the hub.

### 7.1 Controller as hub (standard)

Create a controller class with the app's state and behaviour, and mount the root
component with it. As `mount` uses the model as the hub when you don't pass one, the
root receives the controller as its model, and every nested component receives it as
its hub. The models can then be plain data, such as types shared with an API:

```tsx
import { mount } from 'wallace';
import type { ComponentInstance, Takes } from 'wallace';
import type { Ticket } from './schemas';

class Controller {
  component!: ComponentInstance;
  tickets: Ticket[] = [];
  editing = false;
  close(ticket: Ticket) {
    ticket.closed = true;
    this.component.update();
  }
}

const TicketRow: Takes<Ticket, Controller> = (ticket, { hub }) => (
  <li>
    {ticket.title}
    <button if={hub.editing} on:click={hub.close(ticket)}>Close</button>
  </li>
);

const TicketList: Takes<Controller> = (ctrl) => (
  <ul assign:component>
    <TicketRow.repeat models={ctrl.tickets} />
  </ul>
);

mount("main", TicketList, new Controller());
```

Pass the hub explicitly if the root's model is something else:

```tsx
mount("main", TicketList, tickets, new Controller());
```

A controller can hold references to several components, so long as each one is
assigned to its own property:

```tsx
class Controller {
  page!: ComponentInstance;
  filters!: ComponentInstance;
}

const Filters: Uses<{ hub: Controller }> = (_, { hub }) => (
  <div assign={hub.filters}>...</div>
);

const TicketPage: Takes<Controller> = (ctrl) => (
  <div assign:page>
    <Filters />
    ...
  </div>
);
```

Don't give two components the same assign target, such as `assign:component` on both
the root and a section which also takes the controller as its model. The property only
holds whichever component rendered last, and the other silently stops updating.

### 7.2 Active Models

Make a model active when an item needs behaviour of its own, or should update without
updating its parent. Active models are instances of classes which hold data and logic,
and which hold a reference to their component (set by the `assign` directive) so they
can update it:

```tsx
import { mount } from 'wallace';
import type { ComponentInstance, Takes } from 'wallace';

class Task {
  component!: ComponentInstance;
  done = false;
  constructor(public text: string, public list: TaskList) {}
  toggle() {
    this.done = !this.done;
    this.component.update();
  }
  remove() {
    this.list.remove(this);
  }
}

class TaskList {
  component!: ComponentInstance;
  tasks: Task[];
  constructor(texts: string[]) {
    this.tasks = texts.map(text => new Task(text, this));
  }
  remove(task: Task) {
    this.tasks = this.tasks.filter(t => t !== task);
    this.component.update();
  }
}

const TaskRow: Takes<Task> = (task) => (
  <li assign:component>
    <span on:click={task.toggle()}>{task.text}</span>
    <button on:click={task.remove()}>x</button>
  </li>
);

const TaskListView: Takes<TaskList> = (list) => (
  <ul assign:component>
    <TaskRow.repeat models={list.tasks} />
  </ul>
);

mount("main", TaskListView, new TaskList(["Shop", "Cook"]));
```

This gives you control over exactly what gets updated, e.g. toggling a task only updates
its row. The logic lives in plain classes which can be tested without the DOM.

Here each task holds a reference to its list. Active models can also be combined with
a controller hub: the components still receive the hub, so only give models a reference
to the controller if the models themselves need it.

### 7.3 Hubs lower down the tree

A component can replace the hub for its part of the tree, for example to create a hub
which references that component:

```tsx
class TaskHub {
  constructor (component, parentHub) {
    this.component = component;
    this.db = parentHub.db;
  }
  getTasks () {
    return this.db.fetch(...);
  }
  newTask () {
    this.db.put(...).then(() => {
      this.component.update();
    });
  }
}

const Task = (task) => (<div>{task.name}</div>);

const TaskList = (_, {hub}) => (
  <div>
    <Task.repeat models={hub.getTasks()} />
  </div>
);

TaskList.methods = {
  render(_, hub) {
    this.hub = new TaskHub(this, hub);
    this.update();
  }
};
```

With TypeScript, `mount` requires the root's model to satisfy its hub type if you don't
pass a hub, so create the root's hub before mounting it, as in 7.1.

## 8. Inheritance

You can create a new component definition by extending another one, either preserving the
base's structure, or overriding it:

```tsx
import { extendComponent } from 'wallace';

const Parent = ({name}) => <h1>{name}</h1>;

const Child1 = extendComponent(Parent);
const Child2 = extendComponent(Parent, ({name}) => <h3>{name}</h3>);
```

Either way the new component definition inherits the parent *prototype* and *stubs*.

## 9. Stubs

Stubs are named placeholders for nested components which are requested in the JSX:

```tsx
const MyComponent = () => (
  <div>
    <stub.animation />
    <stub.text />
  </div>
);
```

And defined on the `stub` property of the component definition:

```tsx
MyComponent.stub.animation = () => <div>...</div>;
MyComponent.stub.text = MyTextComponent;
```

Stubs are inherited and can be overridden, which means you can either:

- Set the DOM structure in the base, and implement/override stubs on the child.
- Set the DOM structure in the child, and use/override stubs from the base.

So long as the rendered component has all its stubs defined somewhere, it will work.

Notes:

- Stubs are separate components, so cannot access methods on the containing component
  through `self` (use the model or hub for that kind of thing).

## 10. Helpers

Each of these has their own JSDoc, we just list them here.

### createComponent

Creates new component and renders it, but does not attach it:

```tsx
const component = createComponent(Counter, {count: 0});
document.body.appendChild(component.el);
```

### extendComponent

Define a new component by extending another one:

```tsx
const Foo = extendComponent(Base);
const Bar = extendComponent(Base, () => <div></div>);
```

### mount

Replaces an element with an instance of a component (which it returns):

```tsx
mount("elementId", MyComponent, model, hub);
```

The hub defaults to the model.

### watch

Returns a Proxy of an object which calls `callback` when it, or its nested objects are
modified:

```tsx
const watchedObj = watch([], () => console.log('obj modified'));
watchedObj[0] = 'foo';  // Calls callback.
```

### protect

Returns a Proxy of an object which throws an error if it, or its nested objects are
modified.

```tsx
const protectedObj = protect([]);
protectedObj[0] = 'foo';  // throws error.
```

### Router & route

A component which mounts other components based on the URL hash (e.g. `#/tasks/5`).
It shows the route for the current hash when first rendered, and again whenever the hash
changes. Requires flag `allowBase`, and `allowDismount` to dismount it.

```tsx
import { mount, route, Router } from "wallace";

mount("main", Router, {
  routes: [
    route("", Home),                // matches an empty hash
    route("/tasks", TaskList, () => tasks),
    route("/tasks/{id:int}", TaskDetail, ({ args }) => getTask(args.id))
  ],
  atts: { class: "page" },        // optional attributes for the router's div
  error: (error, router) => {}    // optional, called if no route matches
});
```

The optional third argument to `route` converts the route data (`args`, `params` and
`url`) into the model for the component, and may return a Promise. Without it, the
component gets the route data as its model. Placeholders may be converted with `:int`,
`:float` or `:date`. The optional fourth argument is a cleanup callback which receives
the component when navigating away.

If no route matches, or a converter throws, `error` is called with the error and the
router. The default throws. Call `router.mount(component)` to show a component instead.

The hub passed to the Router is passed to the routed components.

## 11. Flags

You can toggle flags in your babel config to disable certain features for cutting edge
performance and bundle size:

1.  `allowBase` - allows use of `base` in components.
2.  `allowHub` - allows use of `hub` in components.
3.  `allowDismount` - allows components to handle dismounting.
4.  `allowMethods` - allows use of `methods` helper to components.
5.  `allowParts` - allows use of parts.
6.  `allowRepeaterSiblings` - allows repeaters to have siblings.
7.  `allowStubs` - allows use of stubs.

These flags default to true, unless you specify `flags` in the plugin config, in which
case they default to false and you need to explicitly enable those you want:

```tsx
module.exports = {
  plugins: [
    [
      "babel-plugin-wallace",
      {
        flags: {
          allowHub: true,
          allowStubs: false
        },
      }
    ],
    "@babel/plugin-syntax-jsx"
  ],
  presets: ["@babel/preset-typescript", ...]
};
```

The types (and therefore tool tips) are unaffected by these flags, and will treat them
all as being true.

## 12. Development checks

Wallace does some extra checks during development, such as throwing a helpful error if
you use a feature whose flag is off. These are removed if you build with `NODE_ENV` set
to `production`:

```sh
NODE_ENV=production webpack
```

The Babel plugin replaces `process.env.NODE_ENV` in Wallace's code with its value during
compilation, and removes the checks if it is `production`. If `NODE_ENV` isn't set when
compiling, it is left for your bundler to replace, which webpack does based on `mode`.

---
Report any issues to https://github.com/wallace-js/wallace

*/

declare module "wallace" {
  type StubDefinition = {
    [key: string]: ComponentFunction;
  };

  type StubInterface<Stubs> = {
    [K in keyof Stubs]: Stubs[K] extends ComponentFunction ? Stubs[K] : never;
  };

  /**
   * A component function.
   */
  interface ComponentFunction<
    Model = any,
    Hub = any,
    Methods extends object = ComponentMethods<Model, Hub>,
    Stubs extends StubDefinition = {}
  > {
    (
      model: Model,
      xargs: {
        hub: Hub;
        model: Model;
        self: ComponentInstance<Model, Hub, Methods>;
        stub: StubInterface<Stubs>;
        event: Event;
        element: HTMLElement;
      }
    ): JSX.Element;
    repeat({
      models,
      hub,
      part,
      key
    }: {
      models: Array<Model>;
      hub?: Hub;
      part?: string;
      key?: keyof Model | ((item: Model) => any);
      [qualified: `part:${string}`]: boolean;
    }): JSX.Element;
    // This is a proxy for the prototype, so is typed as an instance. TypeScript uses this
    // type for `this` in functions assigned to `methods` or `methods.x`.
    get methods(): ComponentInstance<Model, Hub, Methods>;
    set methods(
      methods: ComponentMethods<Model, Hub, Methods> &
        ThisType<ComponentInstance<Model, Hub, Methods>>
    );
    readonly prototype: ComponentInstance<Model, Hub>;
    readonly stub: Stubs;
  }

  type ComponentMethods<Model, Hub, Methods extends object = {}> = {
    render?(
      this: ComponentInstance<Model, Hub, Methods>,
      model: Model,
      ...hub: HubArg<Hub>
    ): void;
    set?(
      this: ComponentInstance<Model, Hub, Methods>,
      model: Model,
      ...hub: HubArg<Hub>
    ): void;
    update?(this: ComponentInstance<Model, Hub, Methods>): void;
    [key: string]: any;
  };

  /**
   * The hub parameter of `render` and `set`, which is optional unless the hub is typed.
   * The runtime always passes it, but `instance.render(model)` sets the hub to undefined.
   */
  type HubArg<Hub> = unknown extends Hub ? [hub?: Hub] : [hub: Hub];

  /**
   * A type which annotates the model and hub (both optional) which the component takes.
   *
   * It must be placed as shown:
   *
   * ```tsx
   * import type { Takes } from 'wallace';
   * const Task: Takes<iTask> = ({text}) => <div>{text}</div>;
   * ```
   *
   * If you require no model, set it to `null`:
   *
   * ```tsx
   * const Task: Takes<null> = () => <div>Hello</div>;
   * ```
   */
  type Takes<Model = {}, Hub = unknown> = ComponentFunction<Model, Hub>;

  /**
   * A type which annotates the model, hub, methods and stubs (all optional) which the
   * component uses.
   *
   * It must be placed as shown:
   *
   * ```tsx
   * import type { Uses } from 'wallace';
   *
   * const Task: Uses<{
   *    model: Model,
   *    hub: Hub,
   *    methods: Methods,
   *    stub: Stub
   * }> = () => <div></div>;
   * ```
   */
  type Uses<T = {}> = T extends object
    ? T extends { model: any } | { hub: any } | { methods: any } | { stub: any }
      ? ComponentFunction<
          T extends { model: any } ? T["model"] : {},
          T extends { hub: any } ? T["hub"] : unknown,
          T extends { methods: any } ? T["methods"] : {},
          T extends { stub: any } ? T["stub"] : {}
        >
      : ComponentFunction<T>
    : ComponentFunction<T>;
  interface Part {
    update(): void;
  }

  /**
   * The type for a component instance.
   */
  type ComponentInstance<Model = any, Hub = any, Methods extends object = {}> = Component<
    Model,
    Hub,
    Methods
  > &
    Methods;

  /**
   * The component constructor function (typed as a class, but isn't).
   *
   * The methods declare `this` so that it is the instance in functions assigned to
   * `MyComponent.methods`, even without noImplicitThis.
   */
  class Component<Model = any, Hub = any, Methods extends object = {}> {
    el: HTMLElement;
    model: Model;
    hub: Hub;
    ref: { [key: string]: HTMLElement };
    part: { [key: string]: Part };
    base: Component<Model, Hub, Methods>;
    dismount(): void;
    /**
     * The base render method looks like this:
     *
     * ```
     * render(model: Model, hub: Hub) {
     *   this.set(model, hub);
     *   this.update();
     * }
     * ```
     *
     * You can override like so:
     *
     * ```
     * render(model: Model, hub: Hub) {
     *   // do your thing
     *   this.base.render.call(this, model, hub);
     * }
     * ```
     */
    render(
      this: ComponentInstance<Model, Hub, Methods>,
      model: Model,
      ...hub: HubArg<Hub>
    ): void;
    /**
     *
     * The base set method looks like this:
     *
     * ```
     * set(model: Model, hub: Hub) {
     *   this.model = model;
     *   this.hub = hub;
     * }
     * ```
     *
     * But this may be modified by directives such as `watch` and `assign`.
     */
    set(
      this: ComponentInstance<Model, Hub, Methods>,
      model: Model,
      ...hub: HubArg<Hub>
    ): void;
    /**
     * Updates the DOM.
     *
     * You can override like so:
     *
     * ```
     * update() {
     *   // do your thing
     *   this.base.update.call(this);
     * }
     * ```
     */
    update(this: ComponentInstance<Model, Hub, Methods>): void;
  }

  /**
   * Creates a component instance and renders it.
   * @param def
   * @param model
   * @param hub
   */
  function createComponent<Model, Hub, Methods extends object = {}>(
    def: ComponentFunction<Model, Hub, Methods, any>,
    model?: Model,
    hub?: Hub
  ): ComponentInstance<Model, Hub, Methods>;

  /**
   * Use to define a new component which extends another component, meaning it will
   * inherit its prototype and stubs.
   *
   * If componentFunc is omitted, the new component inherits the base's DOM structure.
   *
   * @param base The component definition to inherit from.
   * @param componentFunc A JSX function to override the DOM.
   */
  function extendComponent<Model = any, Hub = any, Methods extends object = {}>(
    base: ComponentFunction<Model, Hub, Methods, any>,
    componentFunc?: ComponentFunction<Model, Hub, Methods, any>
  ): ComponentFunction<Model, Hub, Methods>;

  /**
   * *Replaces* element with an instance of componentDefinition and renders it.
   *
   * Note that the original element is removed along with its attributes (class, id...).
   *
   * If `hub` is omitted, the model is used as the hub, so it must also satisfy the hub
   * type. Pass the hub explicitly if the model is different.
   */
  function mount<Model = any, Hub = any, Methods extends object = {}>(
    element: string | HTMLElement,
    componentDefinition: ComponentFunction<Model, Hub, Methods, any>,
    model?: ModelAsHub<Model, Hub>
  ): ComponentInstance<Model, Hub, Methods>;
  function mount<Model = any, Hub = any, Methods extends object = {}>(
    element: string | HTMLElement,
    componentDefinition: ComponentFunction<Model, Hub, Methods, any>,
    model: Model,
    hub: Hub
  ): ComponentInstance<Model, Hub, Methods>;

  /**
   * The model type when it is also used as the hub. If the hub is untyped (`any`) this is
   * just the model, as intersecting with `any` would disable checking of the model.
   */
  type ModelAsHub<Model, Hub> = 0 extends 1 & Hub ? Model : Model & Hub;

  /**
   * Returns a Proxy of an object which throws an error when it, or its nested objects
   * are modified:
   *
   * ```js
   * const protectedObj = protect([]);
   * protectedObj[0] = 'foo';  // throws error.
   * ```
   */
  function protect<T>(target: T): T;

  type WatchCallback = (target: any, key: string, value: any) => void;

  /**
   * Returns a Proxy of the target which calls `callback` when it, or its nested objects
   * are modified:
   *
   * ```js
   * ar = watch([], callback)
   * obj = watch({}, callback)
   *
   * // all of the following trigger the callback:
   * ar.push(100)
   * obj.x = 100
   * obj.y = {}
   * obj.y.z = 1000
   * ```
   *
   * The original object is also modified.
   *
   * The callback accepts parameters:
   *
   *  - `target` - the object which is being modified.
   *  - `key` - the key being set.
   *  - `value` - the value it is being set to.
   *
   * The callback is called after the modification has occurred.
   *
   * @param {*} target - Any object, including arrays.
   * @param {*} callback - A callback function.
   * @returns a Proxy of the object.
   */
  function watch<T>(target: T, callback: WatchCallback): T;

  /**
   * The data a route passes to its converter, from a hash such as
   * `#/tasks/5?tab=notes` matched by `/tasks/{id:int}`.
   */
  type RouteData = {
    /**
     * The values of the placeholders in the path, e.g. `{ id: 5 }`. They are strings
     * unless converted with `:int`, `:float` or `:date`.
     */
    args: { [key: string]: any };
    /**
     * The query string, e.g. `params.get("tab")` gives `"notes"`.
     */
    params: URLSearchParams;
    /**
     * The hash without the `#`, e.g. `"/tasks/5?tab=notes"`.
     */
    url: string;
  };

  /**
   * Creates a route for the `Router`.
   *
   * ```tsx
   * route("/tasks", TaskList, () => tasks),
   * route("/tasks/{id:int}", TaskDetail, ({ args }) => fetchTask(args.id)),
   * ```
   *
   * The path is split on `/`, and each chunk is either text, which must match exactly,
   * or a placeholder such as `{id}`. Add `:int`, `:float` or `:date` to convert the
   * value. The query string is ignored when matching. The path `""` matches an empty
   * hash.
   *
   * The same component instance is reused each time the route is visited.
   *
   * @param path The path to match, e.g. `/tasks/{id:int}`.
   * @param componentDef The component to show.
   * @param converter Turns the `RouteData` into the component's model, and may return a
   * Promise. If omitted, the component gets the `RouteData` itself.
   * @param cleanup Called with the component when the router shows a different route.
   */
  function route<Model>(
    path: string,
    componentDef: ComponentFunction<Model, any, any, any>,
    converter?: RouteConverter<Model>,
    cleanup?: RouteCleanup<Model>
  ): Route<Model>;

  type RouteConverter<Model> = (routeData: RouteData) => Model | Promise<Model>;
  type RouteCleanup<Model> = (component: ComponentInstance<Model>) => void;

  /**
   * A route, created with `route`.
   */
  interface Route<Model> {
    readonly def: ComponentFunction<Model, any, any, any>;
  }

  /**
   * The model for a `Router`.
   */
  type RouterModel = {
    /**
     * The routes to match the hash against, in order. The first match wins.
     */
    routes: readonly Route<any>[];
    /**
     * Attributes to set on the router's element.
     */
    atts?: Record<string, any>;
    /**
     * Called if no route matches, or a converter throws. Defaults to throwing the error,
     * which the browser reports as an unhandled rejection.
     *
     * ```tsx
     * error: (error, router) => router.mount(createComponent(NotFound, error.message))
     * ```
     */
    error?: (error: Error, router: RouterInstance) => void;
  };

  interface RouterMethods {
    /**
     * Shows the component. By default it replaces the contents of the router's element.
     * Override it to show the page somewhere else, e.g. in a router whose DOM was changed
     * with `extendComponent`.
     */
    mount(component: Component<any>): void;
  }

  /**
   * A `Router` instance, such as the one passed to `error`.
   */
  type RouterInstance = ComponentInstance<RouterModel, any, RouterMethods>;

  type Router = ComponentFunction<RouterModel, any, RouterMethods> & {
    readonly prototype: RouterInstance;
  };

  /**
   * A component which shows other components based on the URL hash, e.g. `#/tasks/5`.
   *
   * ```tsx
   * mount("main", Router, {
   *   routes: [
   *     route("", Home),
   *     route("/tasks/{id:int}", TaskDetail, ({ args }) => fetchTask(args.id))
   *   ],
   *   error: (error, router) => router.mount(createComponent(NotFound, error.message))
   * });
   * ```
   *
   * It shows the route for the current hash when it is first rendered, and again
   * whenever the hash changes. The hub is passed to the routed components.
   *
   * Requires the `allowBase` flag. `allowDismount` is needed to dismount it, which stops
   * it listening for hash changes.
   */
  const Router: Router;
}

type OptionalExpression<T> = T | boolean;
type MustBeExpression = Exclude<any, string>;

/**
 * Custom JSX directives available on any intrinsic element.
 * We can't make it work with qualifiers - that requires a VSCode plugin.
 */
interface DirectiveAttributes extends AllDomEvents {
  /**
   * ## Wallace directive: apply
   *
   * Applies a callback, typically to modify its element, which is accessible via
   * **xargs**.
   *
   * Note that you can use `element` from **xargs** multiple times and each will refer
   * to the element where it is used.
   *
   * ```
   * const MyComponent = (_, { element }) => (
   *   <div>
   *     <div apply={doSomething(element)}></div>
   *     <div apply={doSomethingElse(element)}></div>
   *   </div>
   * );
   * ```
   *
   */
  apply?: MustBeExpression;

  /**
   * ## Wallace directive: assign
   *
   * Assigns the component instance to a value during `render`, typically on the model
   * or the hub.
   *
   * You can either use an expression:
   *
   * ```
   * const MyComponent = ({ id }, { hub }) => (
   *   <div assign={hub.register[id]}>
   *   </div>
   * );
   * ```
   *
   * Or use a qualifier, which is read as being a field on the model:
   *
   * ```
   * const MyComponent = () => (
   *   <div assign:c>
   *   </div>
   * );
   * ```
   *
   * Each target holds one component, so don't use the same target in two components,
   * or in a repeated component (unless it is on the model, or keyed as above). The
   * target holds whichever component rendered last, and updates to the others are
   * silently lost.
   *
   * Be careful not to assign to a watched property which updates this component or a
   * parent, as that will create an infinite loop.
   *
   * In TypeScript, declare a class field which is assigned to with `!`, i.e.
   * `component!: ComponentInstance`, otherwise strict mode reports it is not initialised.
   *
   * May only be used on the root element. Modifies the `set` method.
   */
  assign?: ComponentInstance;

  /**
   * ## Wallace directive: bind
   *
   * Sets up two way binding between an input and data:
   *
   * ```
   * <input type="text" bind={name} />
   * ```
   *
   * Is the equivalent of this:
   *
   * ```
   * <input type="text" value={name} on:change={name = event.target.value} />
   * ```
   *
   * By default it watches the `change` event, but you can specify a different one using
   * the `bind-on` directive:
   *
   * ```
   * <input type="text" bind={name} bind-on:keyup />
   * ```
   *
   * By default it binds to `value` but you can set a different property:
   *
   *```
   * <input type="number" bind:valueAsNumber={name} />
   * ```
   *
   * The data is updated before any `on` handlers for the same event run, so they see
   * the new value:
   *
   * ```
   * <select bind={draft.type} on:change={draft.typeChanged()}>
   * ```
   *
   * A select's value is set after its options are updated, so it may be an option
   * added by a repeat in the same update.
   */
  bind?: MustBeExpression;

  /**
   * ## Wallace directive: bind-as
   *
   * Set input type and binding to the property you likely want for that input type:
   *
   * ```
   * <input bind-as:checkbox={foo} />
   * <input bind-as:date={foo} />
   * <input bind-as:number={foo} />
   * <input bind-as:range={foo} />
   * ```
   *
   * Is the equivalent of this:
   *
   * ```
   * <input type="checkbox" bind:checked={foo} />
   * <input type="date" bind:valueAsDate={foo} />
   * <input type="number" bind:valueAsNumber={foo} />
   * <input type="range" bind:valueAsNumber={foo} />
   * ```
   *
   * Other types like `month`, `time` and `datetime-local` are not supported as they
   * don't use the properties you'd expect.
   *
   * Like `bind` it watches the `change` event, but you can specify a different one with
   * the `bind-on` directive:
   *
   * ```
   * <input bind-as:range={foo} bind-on:input />
   * ```
   */
  "bind-as"?: MustBeExpression;

  /**
   * ## Wallace directive: bind-on
   *
   * Must be used with the `bind` directive, and causes it to watch a different event
   * (the default is `change`)
   *
   * ```
   * <input type="text" bind={name} bind-on:keyup />
   * ```
   */
  "bind-on"?: string;

  /**
   * ## Wallace directive: class
   *
   * Without a qualifier this acts as a normal attribute:
   *
   * ```
   * <div class={foo} ></div>
   * ```
   *
   * With a qualifier it defines a group of classes which can be toggled:
   *
   * ```
   * <div class:danger="danger red" toggle:danger={expr}></div>
   * ```
   */
  class?: any;

  /**
   * ## Wallace directive: css
   *
   * Shorthand for `fixed:class`:
   *
   * ```
   * <div css={foo} ></div>
   * ```
   */
  css?: string;

  /**
   * ## Wallace directive: hub
   *
   * Specifies alternative `hub` for stubs, nested or repeated components.
   *
   * ```
   * <MyComponent hub={altHub} />
   * ```
   */
  hub?: any;

  /**
   * @deprecated Use `bind-on`, e.g. `bind-on:keyup`.
   */
  event?: string;

  /**
   * ## Wallace directive: fixed
   *
   * Sets the value of an attribute from an expression at point of component definition,
   * as such the expression may not access model or xargs. See also `css` directive.
   *
   * Requires a qualifer, which is the name of the attribute to set.
   *
   * ```
   * <div fixed:class={foo} ></div>
   * ```
   */
  fixed?: string;

  /**
   * ## Wallace directive: help
   *
   * Does nothing other than show this tooltip.
   *
   * ### Directives:
   *
   * - `apply` runs a callback to modify an element.
   * - `assign` assigns the component instance to a value.
   * - `bind` updates a value when an input is changed.
   * - `bind-as` binds and sets input's type.
   * - `bind-on:xyz` changes the event which `bind` reacts to.
   * - `class:xyz` defines a set of classes to be toggled.
   * - `css` shorthand for `fixed:class`.
   * - `fixed:xyz` sets a attribute from an expression at definition.
   * - `hide` sets an element's hidden property.
   * - `html` Set the element's `innerHTML` property.
   * - `hub` specifies hub for nested/repeated components.
   * - `if` excludes an element or nested component from the DOM.
   * - `key` specifies a key for repeated components.
   * - `model` specifies model for nested components.
   * - `models` specifies models repeated components.
   * - `on:xyz` creates an event handler (note the code is copied).
   * - `part:xyz` saves a reference to part of a component so it can be updated.
   * - `ref:xyz` saves a reference to an element or nested component.
   * - `show` sets an element's hidden property.
   * - `style:xyz` sets a specific style property.
   * - `toggle:xyz` toggles `xyz` as defined by `class:xyz` on same element, or class
   *   `xyz`.
   * - `unique` can be set on components which are only used once for better performance.
   * - `watch` watches the model or the hub.
   *
   * See more by hovering on a specific directive.
   * Qualifiers like `class:danger` break the tool tip. Try `class x:danger`.
   *
   * ### Nesting syntax:
   *
   *   ```
   *   <MyComponent model={singleModel} />
   *   <MyComponent.repeat models={arrayOfModel} />
   *   <MyComponent.repeat models={arrayOfModel} key="id"/>
   *   <MyComponent.repeat models={arrayOfModel} key={(i) => i.id}/>
   *   ```
   */
  help?: boolean;

  /** ## Wallace directive: hide
   *
   * Set the element's `hidden` property and if true, does not render dynamic elements
   * underneath.
   */
  hide?: MustBeExpression;

  /** ## Wallace directive: html
   *
   * Set the element's `innerHTML` property.
   */
  html?: MustBeExpression;

  /** ## Wallace directive: if
   *
   * Excludes this element from the DOM completely if the condition is false,
   * and does not render dynamic elements underneath.
   * When the condition becomes true, the element is reattached.
   *
   * May not be used on a repeat. Pass an empty array instead:
   *
   * ```
   * <Row.repeat models={show ? rows : []} />
   * ```
   */
  if?: MustBeExpression;

  /** ## Wallace directive: key
   *
   * Specifies a key for repeated components, creating an association between the key
   * and the nested component.
   *
   * You can specify a property as a string or a function.
   */
  key?: any;

  /**
   * ## Wallace directive: part
   *
   * Saves a reference to part of a component allowing you to update it independently.
   *
   * ```
   * <div part:title>
   *   {name}
   * </div>
   * ```
   *
   * ```
   * component.part.title.update();
   * ```
   */
  part?: string | null;

  /**
   * ## Wallace directive: model
   *
   * Specifies model for a nested component.
   */
  model?: MustBeExpression;

  /**
   * ## Wallace directive: models
   *
   * Specifies models for a repeated component.
   */
  models?: MustBeExpression;

  /**
   * ## Wallace directive: on
   *
   * Adds an event listener. Note the code is copied into the listener, so write the
   * call, not a function. Use xargs to access the event or element:
   *
   * ```
   * const MyComponent = (_, { event }) => (
   *    <button on:click={clickHandler(event)} />
   * );
   * ```
   *
   * Write `on:submit={event.preventDefault()}`, not `on:submit={e => e.preventDefault()}`.
   *
   * Requires a qualifier, but you lose the tooltip in that format.
   */
  on?: MustBeExpression;

  /**
   * ## Wallace directive: ref
   *
   * Saves a reference to an element or nested component.
   *
   * ```
   * <div ref:title>
   *   {name}
   * </div>
   * ```
   *
   * ```
   * component.ref.title.textContent = 'hello';
   * ```
   */
  ref?: string | null;

  /** ## Wallace directive: show
   *
   * Set the element's `hidden` property and if false, does not render dynamic elements
   * underneath.
   */
  show?: MustBeExpression;

  /**
   * ## Wallace directive: style
   *
   * Sets a style property.
   *
   * ```
   * <div style:color={getColor()}></div>
   * ```
   *
   * Requires a qualifier, but you lose the tooltip in that format.
   */
  style?: string;

  /**
   * ## Wallace directive: toggle
   *
   * Toggles classes, with two use options.
   *
   * If there is a set of classes named with `class:xyz` then it toggles those classes:
   *
   * ```
   * <div class:danger="danger red" toggle:danger={expr}></div>
   * ```
   *
   * If there isn't, then it treats the qualifier as the class name:
   * ```
   * <div toggle:danger={expr}></div>
   * ```
   *
   * Requires a qualifier, but you lose the tooltip in that format.
   */
  toggle?: string;

  /**
   * ## Wallace directive: unique
   *
   * Performance optimisation that can be applied to a component which is only used once.
   *
   * May only be used on the root element.
   */
  unique?: boolean;

  /**
   * ## Wallace directive: watch
   *
   * Wraps the model in a `watch` call which updates the component by overriding the
   * `set` method:
   *
   * ```
   * function set(model, hub) {
   *   this.model = watch(model, () => this.update());
   *   this.hub = hub;
   * }
   * ```
   *
   * You can provide a different callback to `watch`:
   *
   * ```
   * const MyComponent = () => (
   *   <div watch={(target, key, value) => foo()}></div>
   * );
   * ```
   *
   * For more complex use cases, import the `watch` function and use it in an overridden
   * `render` method.
   *
   * May only be used on the root element. Modifies the `set` method.
   */
  watch?: OptionalExpression<CallableFunction>;
}

// This makes this a module, which is needed to declare global, which is needed to make
// LibraryManagedAttributes work.
export {};

type NativeIntrinsicElements = {
  [K in keyof HTMLElementTagNameMap]: DirectiveAttributes & {
    style?: string;
    class?: string;
    [attr: string]: any;
  };
};

// WARNING - check that your changes here don't break standard html autocomplete
// in JSX. The following should autocomplete button and allow style:
//
// <button style="width:20px" >

declare global {
  // ComponentFunction requires `repeat`, `methods` and `stub` so that reading them
  // doesn't add `undefined` with strictNullChecks. A component is an arrow function,
  // which only has these properties if Function does. Typing them as `never` stops their
  // use elsewhere.
  interface Function {
    readonly repeat: never;
    readonly methods: never;
    readonly stub: never;
  }

  namespace JSX {
    // This allows <Foo model={x} hub={h} if={y} ref:foo part:bar />
    // The model may be omitted if it is null, i.e. from Takes<null>. The tuples stop
    // this applying to every model when strictNullChecks is off.
    type Wrapper<Model, Hub> =
      | Model
      | (([Model] extends [null] ? { model?: Model } : { model: Model }) & {
          hub?: Hub;
          if?: boolean;
          part?: string;
          [qualified: `ref:${string}` | `part:${string}`]: boolean;
        });

    type LibraryManagedAttributes<C, P> =
      C extends ComponentFunction<infer Model, infer Hub, any, any>
        ? Wrapper<Model, Hub>
        : P;

    interface IntrinsicElements extends NativeIntrinsicElements {
      [elemName: string]: DirectiveAttributes & Record<string, any>;
    }
    interface Element {}
    interface ElementClass {}
    interface IntrinsicAttributes {}
    interface ElementAttributesProperty {
      model: {};
    }
  }

  /**
   * This lists every DOM event (`on:click` etc.) for autocomplete only. The docs are on
   * the `on` directive, as TypeScript doesn't show JSDoc for keys of mapped types. Other
   * events, such as `on:item-selected`, are allowed by the `[attr: string]: any` on
   * elements.
   */
  type AllDomEvents = {
    [K in keyof HTMLElementEventMap as `on:${K}`]?: MustBeExpression;
  };
}
