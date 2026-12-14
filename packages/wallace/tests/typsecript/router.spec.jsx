import "../utils";

describe("Router", () => {
  test("accepts converters which return a model or a promise of one", () => {
    expect(`
      import { mount, route, Router, Takes } from "wallace";

      interface User {
        id: number;
      }
      const UserPage: Takes<User> = ({ id }) => <div>{id}</div>;
      const loadUser = (id: number): Promise<User> => Promise.resolve({ id });

      mount("main", Router, {
        routes: [
          route("/a/{id:int}", UserPage, ({ args }) => ({ id: args.id })),
          route("/b/{id:int}", UserPage, ({ args }) => loadUser(args.id))
        ]
      });
    `).toHaveNoTypeErrors();
  });

  test("rejects converters which return the wrong model", () => {
    // Not passed to route directly, as strict mode reports that on the argument.
    expect(`
      import { RouteConverter } from "wallace";

      interface User {
        id: number;
      }
      const good: RouteConverter<User> = () => Promise.resolve({ id: 1 });
      const bad: RouteConverter<User> = () => Promise.resolve({ id: "x" });
    `).toHaveTypeErrors([
      "Type 'Promise<{ id: string; }>' is not assignable to type 'User | Promise<User>'. Type 'Promise<{ id: string; }>' is not assignable to type 'Promise<User>'. Type '{ id: string; }' is not assignable to type 'User'. Types of property 'id' are incompatible. Type 'string' is not assignable to type 'number'."
    ]);
  });

  test("passes the router instance to error", () => {
    expect(`
      import { createComponent, mount, Router, Takes } from "wallace";

      const NotFound: Takes<string> = msg => <div>{msg}</div>;

      mount("main", Router, {
        routes: [],
        error: (error, router) => {
          router.el.textContent = error.message;
          router.mount(createComponent(NotFound, error.message));
          router.foo();
        }
      });
    `).toHaveTypeErrors(["Property 'foo' does not exist on type 'RouterInstance'."]);
  });

  test("only accepts routes created with route", () => {
    expect(`
      import { mount, route, Router, Takes } from "wallace";

      const Page: Takes<null> = () => <div></div>;

      mount("main", Router, {
        routes: [route("/page", Page), ["/other", Page]]
      });
    `).toHaveTypeErrors([
      "Property 'def' is missing in type '[string, Takes<null>]' but required in type 'Route<any>'."
    ]);
  });

  test("allows overriding mount when extending", () => {
    expect(`
      import { extendComponent, Router } from "wallace";

      const MyRouter = extendComponent(Router, () => (
        <div>
          <div ref:page></div>
        </div>
      ));
      MyRouter.methods.mount = function (component) {
        this.ref.page.appendChild(component.el);
      };
      Router.prototype.mount = function (component) {
        this.el.appendChild(component.el);
      };
      MyRouter.methods.mount = function (component) {
        component.nope();
      };
    `).toHaveTypeErrors([
      "Property 'nope' does not exist on type 'Component<any, any, {}>'."
    ]);
  });
});
