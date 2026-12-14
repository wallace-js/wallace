/*
Due to async functions:

 - The worker goes a bit wild when a test fails.
 - You need to mount the Router inside each test.

 There are no checks on duplicate routes or args.
*/
import { Router, route, extendComponent } from "wallace";
import { testMount } from "../utils";

if (wallaceConfig.flags.allowBase) {
  /**
   * Sets the hash and waits for async code to run. Call with `await`.
   */
  async function setHash(hash) {
    window.location.hash = hash;
    window.dispatchEvent(new Event("hashchange"));

    // Flush microtasks + async/await chains
    await Promise.resolve();
    await Promise.resolve();
  }

  const Home = () => <div>Home</div>;
  const Page1 = () => <div>Page1</div>;
  const Page2 = () => <div>Page2</div>;
  // The router routes as soon as it renders, so each test starts from an empty hash,
  // which every router below matches with this route (or handles with `error`).
  const home = () => route("", Home);

  beforeEach(() => {
    window.location.hash = "";
  });

  test("Test setHash helper", () => {
    let calls = 0;
    window.addEventListener("hashchange", () => Promise.resolve(calls++));
    setHash("page1");
    expect(window.location.hash).toBe("#page1");
    expect(calls).toBe(1);
  });

  // Without allowDismount, routers are never dismounted, so every router mounted earlier
  // in this file keeps listening, and routes again on each hash change. Those which share
  // routes with a later test would move its page into their own element, and those
  // without a matching route would throw. So the tests below only run with it on.
  if (wallaceConfig.flags.allowDismount) {
    describe("Routing basics", () => {
      const model = {
        routes: [home(), route("/page1", Page1), route("/page2", Page2)]
      };

      test("Initial render", async () => {
        const component = testMount(Router, model);
        expect(component).toRender("<div></div>");
        await setHash("");
        expect(component).toRender("<div><div>Home</div></div>");
      });

      test("Routes to the current hash on render", async () => {
        window.location.hash = "/page1";
        const component = testMount(Router, model);
        await Promise.resolve();
        await Promise.resolve();
        expect(component).toRender("<div><div>Page1</div></div>");
      });

      test("Stops listening when dismounted", async () => {
        const convert = jest.fn();
        const component = testMount(Router, {
          routes: [home(), route("/page1", Page1, convert)]
        });
        component.dismount();
        await setHash("/page1");
        expect(convert).not.toHaveBeenCalled();
      });

      test("Goes to correct page", async () => {
        const component = testMount(Router, model);
        await setHash("/page2");
        expect(component).toRender("<div><div>Page2</div></div>");
        await setHash("/page1");
        expect(component).toRender("<div><div>Page1</div></div>");
        await setHash("/page1");
        expect(component).toRender("<div><div>Page1</div></div>");
        await setHash("/page2?foo=bar");
        expect(component).toRender("<div><div>Page2</div></div>");
      });

      test("Unknown route shows error", async () => {
        const error = jest.fn();
        testMount(Router, {
          ...model,
          error
        });

        await setHash("/xyz");

        expect(error).toHaveBeenCalled();
        expect(error.mock.calls[0][0]).toBeInstanceOf(Error);
      });
    });

    describe("Router customisation", () => {
      test("Can configure div", async () => {
        const model = {
          atts: { id: "foo", class: "danger" },
          routes: [home()]
        };
        const component = testMount(Router, model);
        expect(component).toRender(`<div id="foo" class="danger"></div>`);
      });

      test("Can provide cleanup", async () => {
        const cleanup = jest.fn();
        const model = {
          routes: [
            home(),
            route(
              "/page1",
              Page1,
              x => x,
              route => cleanup(route)
            ),
            route("/page2", Page2)
          ]
        };
        const component = testMount(Router, model);
        await setHash("/page1");
        expect(component).toRender("<div><div>Page1</div></div>");
        expect(cleanup).not.toHaveBeenCalled();
        await setHash("/page2");
        expect(component).toRender("<div><div>Page2</div></div>");
        expect(cleanup.mock.calls[0][0].el.outerHTML).toBe("<div>Page1</div>");
        await setHash("/page1");
        expect(component).toRender("<div><div>Page1</div></div>");
        expect(cleanup.mock.calls.length).toBe(1);
      });

      test("Can provide custom error handler", async () => {
        const model = {
          error: (error, router) => (router.el.innerHTML = error.message.substring(0, 3)),
          routes: []
        };
        const component = testMount(Router, model);
        await setHash("/xyz");
        expect(component).toRender(`<div>Rou</div>`);
      });

      test("Can extend router", async () => {
        const MyRouter = extendComponent(Router, ({ foo }) => (
          <div class="container">
            <span>{foo}</span>
            <div class="page" ref:div></div>
          </div>
        ));
        MyRouter.prototype.mount = function (component) {
          const div = this.ref.div;
          div.innerHTML = "";
          div.appendChild(component.el);
        };

        const model = {
          foo: "bar",
          routes: [home(), route("/page2", Page2)]
        };

        const component = testMount(MyRouter, model);
        await setHash("/page2");
        expect(component).toRender(`
        <div class="container">
          <span>bar</span>
          <div class="page">
            <div>Page2</div>
          </div>
        </div>
      `);
      });
    });

    describe("Route model conversion", () => {
      const Page = ({ foo }) => <div>{foo}</div>;
      test("Works with promise and normal function", async () => {
        const model = {
          routes: [
            home(),
            route("/page1/{foo}", Page, ({ args }) => ({ foo: args.foo + 1 })),
            route("/page2/{foo}", Page, ({ args }) =>
              Promise.resolve({ foo: args.foo + 2 })
            )
          ]
        };
        const component = testMount(Router, model);
        await setHash("/page1/a");
        expect(component).toRender("<div><div>a1</div></div>");
        await setHash("/page2/b");
        expect(component).toRender("<div><div>b2</div></div>");
      });

      test("Can read url", async () => {
        const model = {
          routes: [
            home(),
            route("/page1", Page, ({ url }) => ({
              foo: url
            }))
          ]
        };
        const component = testMount(Router, model);
        await setHash("/page1?name=Jonathan%20Smith&age=18");
        expect(component).toRender(
          "<div><div>/page1?name=Jonathan%20Smith&amp;age=18</div></div>"
        );
      });

      test("Can read params", async () => {
        const model = {
          routes: [
            home(),
            route("/page1", Page, ({ params }) => ({
              foo: params.get("name")
            }))
          ]
        };
        const component = testMount(Router, model);
        await setHash("/page1?name=Jonathan%20Smith&age=18");
        expect(component).toRender("<div><div>Jonathan Smith</div></div>");
      });
    });

    describe("Route args conversion", () => {
      const Page = () => <div></div>;
      let args;
      const model = {
        routes: [
          home(),
          route("/page1/{x:int}/{y:float}/{z:date}", Page, path => {
            args = path.args;
          })
        ]
      };

      test("Converts to correct types", async () => {
        testMount(Router, model);
        await setHash("/page1/2/5.2/2021-05-10");
        expect(args).toStrictEqual({ x: 2, y: 5.2, z: new Date("2021-05-10") });
      });
    });
  } else {
    // Each router gets its own routes, and an error handler which doesn't throw, so that
    // routers from earlier tests don't interfere.
    describe("Without allowDismount", () => {
      test("Routes on render and when the hash changes", async () => {
        const component = testMount(Router, {
          routes: [home(), route("/page1", Page1)],
          error: () => {}
        });
        await setHash("");
        expect(component).toRender("<div><div>Home</div></div>");
        await setHash("/page1");
        expect(component).toRender("<div><div>Page1</div></div>");
      });

      test("Calls error for an unknown route", async () => {
        const error = jest.fn();
        testMount(Router, {
          routes: [home()],
          error
        });
        await setHash("/xyz");
        expect(error).toHaveBeenCalled();
        expect(error.mock.calls[0][0]).toBeInstanceOf(Error);
      });
    });
  }
} else {
  test("at least one test", () => {
    expect(true).toBe(true);
  });
}
