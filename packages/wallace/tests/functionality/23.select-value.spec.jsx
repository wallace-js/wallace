/**
 * A select's value (from `bind` or `value`) is set after its children are updated, as
 * the option it selects may only be added by a repeat in the same update.
 */
import { testMount } from "../utils";

const mimicUserInput = (input, value) => {
  input.value = value;
  input.dispatchEvent(new Event("change"));
};

const TypeOption = ({ value }) => <option value={value}>{value}</option>;
const options = values => values.map(value => ({ value }));

const permutations = [
  ["Sequential", 0],
  ["Keyed", 1]
];

describe.each(permutations)("Select with repeated options (%s)", (_, keyed) => {
  const BoundSelect = keyed
    ? model => (
        <div>
          <select bind={model.type}>
            <TypeOption.repeat models={model.types} key="value" />
          </select>
        </div>
      )
    : model => (
        <div>
          <select bind={model.type}>
            <TypeOption.repeat models={model.types} />
          </select>
        </div>
      );

  const ValueSelect = keyed
    ? model => (
        <div>
          <select value={model.type}>
            <TypeOption.repeat models={model.types} key="value" />
          </select>
        </div>
      )
    : model => (
        <div>
          <select value={model.type}>
            <TypeOption.repeat models={model.types} />
          </select>
        </div>
      );

  test.each([
    ["bind", BoundSelect],
    ["value", ValueSelect]
  ])("%s selects an option added on first render", (_, Select) => {
    const model = { type: "resident", types: options(["owner", "resident"]) };
    const component = testMount(Select, model);
    expect(component.el.querySelector("select").value).toBe("resident");
  });

  test.each([
    ["bind", BoundSelect],
    ["value", ValueSelect]
  ])("%s selects an option added in the same update", (_, Select) => {
    const model = { type: "owner", types: options(["owner"]) };
    const component = testMount(Select, model);
    const select = component.el.querySelector("select");
    expect(select.value).toBe("owner");
    model.types = options(["owner", "tenant"]);
    model.type = "tenant";
    component.update();
    expect(select.value).toBe("tenant");
  });

  test.each([
    ["bind", BoundSelect],
    ["value", ValueSelect]
  ])("%s selects an option added after the value was set", (_, Select) => {
    const model = { type: "tenant", types: options(["owner"]) };
    const component = testMount(Select, model);
    const select = component.el.querySelector("select");
    model.types = options(["owner", "tenant"]);
    component.update();
    expect(select.value).toBe("tenant");
  });

  test("bind updates the model on change", () => {
    const model = { type: "owner", types: options(["owner", "tenant"]) };
    const component = testMount(BoundSelect, model);
    mimicUserInput(component.el.querySelector("select"), "tenant");
    expect(model.type).toBe("tenant");
  });
});

describe("Conditional select with repeated options", () => {
  const Form = model => (
    <div>
      <select if={model.show} bind={model.type}>
        <TypeOption.repeat models={model.types} />
      </select>
      <span>{model.text}</span>
    </div>
  );

  test("is hidden and shown, and later watches still run", () => {
    const model = {
      show: true,
      type: "resident",
      types: options(["owner", "resident"]),
      text: "a"
    };
    const component = testMount(Form, model);
    expect(component.el.querySelector("select").value).toBe("resident");

    model.show = false;
    model.text = "b";
    component.update();
    expect(component.el.querySelector("select")).toBe(null);
    expect(component.el.querySelector("span").textContent).toBe("b");

    model.show = true;
    model.type = "tenant";
    model.types = options(["owner", "tenant"]);
    model.text = "c";
    component.update();
    expect(component.el.querySelector("select").value).toBe("tenant");
    expect(component.el.querySelector("span").textContent).toBe("c");
  });
});

if (wallaceConfig.flags.allowRepeaterSiblings) {
  describe("Select with fixed and repeated options", () => {
    const Select = model => (
      <div>
        <select bind={model.type}>
          <option value="">Choose</option>
          <TypeOption.repeat models={model.types} />
        </select>
      </div>
    );

    test("selects a repeated option added in the same update", () => {
      const model = { type: "", types: [] };
      const component = testMount(Select, model);
      const select = component.el.querySelector("select");
      expect(select.value).toBe("");
      model.types = options(["owner", "tenant"]);
      model.type = "tenant";
      component.update();
      expect(select.value).toBe("tenant");
    });
  });
} else {
  test("dummy test", () => {});
}
