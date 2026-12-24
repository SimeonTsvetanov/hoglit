// The module contexts: what each module may do while the app runs. A context lets a module do only what its manifest
// names, so that the documents generated from the manifests stay true.
import type { ModuleContext, ModuleId, Port } from "@app/core/contracts";
import type { AppModule } from "./app-module.ts";
import type { Registry, RegistryOptions } from "./registry.ts";

interface ContextOptions
  extends Pick<RegistryOptions, "modules" | "bodies">, Pick<ModuleContext, "send" | "openerOf"> {}

/** Creates one context per module of this build and returns the function that finds a module's context. */
export function createContexts({
  modules,
  bodies,
  send,
  openerOf,
}: ContextOptions): Registry["contextOf"] {
  const bodyOfPort = new Map<object, unknown>(bodies.map(({ port, body }) => [port, body]));
  const contexts = new Map<ModuleId, ModuleContext>(
    modules.map((module) => [module.id, createContext(module)]),
  );

  function contextOf(id: ModuleId): ModuleContext {
    if (id.startsWith("core.")) {
      throw new Error(
        `${id} has no context, because core rules are pure functions and need none. ` +
          `Import them from the door of ${id} and call them directly.`,
      );
    }
    const context = contexts.get(id);
    if (context === undefined) {
      throw new Error(
        `${id} has no context, because it is not in this build. ` +
          `Add its manifest to MODULES, or ask "offBy" first.`,
      );
    }
    return context;
  }

  function createContext(module: AppModule): ModuleContext {
    return {
      send: (name, payload) => {
        if (!module.emits.includes(name)) {
          throw new Error(
            `${module.id} may not send "${name}", because its manifest does not name it. Add it to "emits", ` +
              `or call the module that sends it and hand over its context, found with "contextOf".`,
          );
        }
        send(name, payload);
      },
      bodyOf: <Body>(port: Port<Body>): Body => {
        refuseUnlessNeeded(module, port.id);
        // The start checks modules and not ports: a module with two ports passes as soon as one of them has a body. So a
        // missing second body is found only here.
        if (!bodyOfPort.has(port)) {
          throw new Error(
            `${module.id} asks for a port of ${port.id} that has no body. ` +
              `Hand a body to startRegistry, made with the "bind" of that port.`,
          );
        }
        // The compiler cannot check this cast. It holds because a body is made with the `bind` of its own port.
        return bodyOfPort.get(port) as Body;
      },
      contextOf: (id) => {
        refuseUnlessNeeded(module, id);
        return contextOf(id);
      },
      openerOf: (file) => {
        refuseUnlessNeeded(module, "shell.registry");
        return openerOf(file);
      },
    };
  }

  return contextOf;
}

function refuseUnlessNeeded(module: AppModule, id: ModuleId): void {
  const needs: readonly ModuleId[] = module.needs;
  if (!needs.includes(id)) {
    throw new Error(
      `${module.id} may not use ${id}, because its manifest does not name it. Add it to "needs"; ` +
        `where the compiler refuses that, as between two features, send an event that ${id} hears.`,
    );
  }
}
