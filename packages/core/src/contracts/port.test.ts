import { type BoundBody, definePort, type Port } from "@app/core/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";

interface Lamp {
  readonly turnOn: () => string;
}

const lampPort: Port<Lamp> = definePort("platform.lamp");

describe("definePort", () => {
  it("ties a body to its port and hands over the very same body", () => {
    const lamp: Lamp = { turnOn: () => "light" };
    const bound = lampPort.bind(lamp);
    expect(lampPort.id).toBe("platform.lamp");
    expect(bound.port).toBe(lampPort);
    expect(bound.body).toBe(lamp);
    expectTypeOf(bound).toEqualTypeOf<BoundBody<Lamp>>();
  });

  it("makes another port at every call, because one module may have several", () => {
    const secondPort: Port<Lamp> = definePort("platform.lamp");
    expect(secondPort.bind({ turnOn: () => "light" }).port).not.toBe(lampPort);
  });

  it("refuses a body that does not fulfil the interface", () => {
    // @ts-expect-error -- `turnOn` is missing
    lampPort.bind({});
  });

  it("refuses an id outside the platform layer", () => {
    // @ts-expect-error -- only a platform module owns a port
    definePort<Lamp>("shell.look");
  });
});
