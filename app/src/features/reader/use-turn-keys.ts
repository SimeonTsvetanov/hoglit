// The keys that turn a page, for as long as the page is in front.
import type { ModuleContext, TurnWay } from "@app/core/contracts";
import { type KeysPort, keysPort } from "@app/platform/keys";
import { useEffect, useEffectEvent } from "react";
import { useIsTop } from "../../shell/layers/index.ts";
import type { OpenBook } from "../../shell/reading/index.ts";
import { USUAL } from "./text-steps.ts";
import { useTextSettings } from "./use-text-settings.ts";

/**
 * Turns with each press. Not while a sheet or an alert is open: the keys then belong to that.
 *
 * The volume keys of a phone turn only what is read in silence. Whoever listens needs them for the volume, also while the voice has
 * a pause; and who wants them for the volume alone says so in Settings.
 */
export function useTurnKeys(
  context: ModuleContext,
  page: Pick<OpenBook, "isReadAloud"> | undefined,
  onTurn: (way: TurnWay) => void,
): void {
  const isTop = useIsTop();
  const keys = context.bodyOf(keysPort);
  useKeys(isTop ? keys : undefined, onTurn);
  const settings = useTextSettings(context, undefined)?.settings; // the same for every book
  const isWanted = settings !== undefined && (settings.turnsWithVolume ?? USUAL.turnsWithVolume);
  useKeys(isTop && isWanted && page?.isReadAloud !== true ? keys.volume : undefined, onTurn);
}

/** Listens to these keys for as long as they are given. */
function useKeys(keys: Pick<KeysPort, "listen"> | undefined, onTurn: (way: TurnWay) => void): void {
  const turn = useEffectEvent(onTurn);
  useEffect(
    () =>
      keys?.listen((way) => {
        turn(way);
      }),
    [keys],
  );
}
