// A port as a value. An interface alone is gone when the app runs, so something has to stand for it there.
import type { ModuleId } from "./layers.ts";

/** A body tied to its port, made with `Port.bind`. */
export interface BoundBody<Body = unknown> {
  readonly portId: ModuleId<"platform">;
  readonly body: Body;
}

/** Stands for the interface `Body`: a composition root hands the body over with it, a module asks for the body with it. */
export interface Port<Body> {
  readonly id: ModuleId<"platform">;
  /** Ties a body to this port. A body that does not fulfil the interface does not compile. */
  readonly bind: (body: Body) => BoundBody<Body>;
}

/**
 * Declares a port. Called once, beside the interface it stands for.
 *
 * @param id - The id of the platform module that owns the interface.
 *
 * @example
 * export const storagePort: Port<StoragePort> = definePort("platform.storage");
 */
export function definePort<Body>(id: ModuleId<"platform">): Port<Body> {
  return { id, bind: (body) => ({ portId: id, body }) };
}
