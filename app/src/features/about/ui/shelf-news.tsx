// The quiet note above the buttons of the shelf, with a row that leads on and a way to put it away.
import type { ReactNode } from "react";
import {
  type InstallWay,
  openScreen,
  type PartProps,
  useInstallWay,
} from "../../../shell/layers/index.ts";
import { NewsNote, Row } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { INSTALL, NEWS } from "../drawings.ts";
import { install } from "../install.ts";
import { closeNews, type News, useNews } from "../news.ts";
import { aboutWords } from "../words.ts";

/** Empty most of the time. */
export function ShelfNews({ context }: PartProps): ReactNode {
  const say = useWords(aboutWords);
  const way = useInstallWay();
  const news = useNews(context);
  return (
    <NewsNote closeLabel={say("news.close")} onClose={closeNews}>
      {news && <NewsRow news={news} way={way} />}
    </NewsNote>
  );
}

function NewsRow({ news, way }: { readonly news: News; readonly way: InstallWay }): ReactNode {
  const say = useWords(aboutWords);
  return news.about === "update" ? (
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
  );
}
