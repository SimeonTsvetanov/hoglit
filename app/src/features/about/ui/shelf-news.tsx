// The quiet note above the buttons of the shelf, with a row that leads on and a way to put it away.
import type { ReactNode } from "react";
import { openScreen, type PartProps, useInstallWay } from "../../../shell/layers/index.ts";
import { IconButton, Row } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { INSTALL, NEWS } from "../drawings.ts";
import { install } from "../install.ts";
import { closeNews, useNews } from "../news.ts";
import { aboutWords } from "../words.ts";
import "./shelf-news.css";

/** Empty most of the time. */
export function ShelfNews({ context }: PartProps): ReactNode {
  const say = useWords(aboutWords);
  const way = useInstallWay();
  const news = useNews(context);
  return (
    // Always there: a screen reader only speaks of what changes in a place it knows already.
    <div role="status">
      {news && (
        <div className="about-news">
          {news.about === "update" ? (
            <Row
              icon={NEWS}
              text={say("news.updated")}
              note={fillText(say("about.version"), { number: news.number })}
              onClick={() => {
                closeNews();
                openScreen("main.about");
              }}
            />
          ) : (
            <Row
              icon={INSTALL}
              text={say("install.offer")}
              note={say("install.why")}
              onClick={() => {
                closeNews();
                install(way);
              }}
            />
          )}
          <IconButton icon="close" label={say("news.close")} onClick={closeNews} />
        </div>
      )}
    </div>
  );
}
