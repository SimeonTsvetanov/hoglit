// Entry of the web app. Until T-11 it only proves that the app builds with code from the layers below it.
// TODO(T-11): choose the web bodies, hand them to the shell and start the registry.
import type { LayerName } from "@app/core";
import { ENGINES_LAYER } from "@app/engines";
import { PLATFORM_LAYER } from "@app/platform";

const linkedLayers: readonly LayerName[] = [PLATFORM_LAYER, ENGINES_LAYER];

document.documentElement.dataset["layers"] = linkedLayers.join(" ");
